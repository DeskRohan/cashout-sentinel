import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  startAfter,
  where,
  type DocumentData,
  type QueryConstraint,
  type QueryDocumentSnapshot,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { appendAuditLog } from "./audit";
import {
  mapEntityToFirestoreDoc,
  type ImportEntity,
} from "./csvImport";
import {
  atmLocationSchema,
  complaintSchema,
  transactionSchema,
  withdrawalSchema,
} from "./schemas";

export interface RecordItem {
  id: string;
  data: DocumentData;
}

export interface RecordsPageResult {
  items: RecordItem[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

export interface RecordsQueryOptions {
  entity: ImportEntity;
  pageSize?: number;
  cursor?: QueryDocumentSnapshot<DocumentData> | null;
  status?: string;
  cityPrefix?: string;
  sortField?: string;
  sortDir?: "asc" | "desc";
}

const DEFAULT_SORT: Record<ImportEntity, string> = {
  complaints: "reportedAt",
  transactions: "txnAt",
  atmLocations: "cityLower",
  withdrawals: "withdrawnAt",
};

export async function getRecordById(
  entity: ImportEntity,
  id: string
): Promise<RecordItem | null> {
  const snap = await getDoc(doc(db, entity, id.trim()));
  if (!snap.exists()) return null;
  return { id: snap.id, data: snap.data() };
}

export async function queryRecordsPage(
  opts: RecordsQueryOptions
): Promise<RecordsPageResult> {
  const pageSize = opts.pageSize ?? 20;
  const constraints: QueryConstraint[] = [];

  if (opts.entity === "complaints" && opts.status) {
    constraints.push(where("status", "==", opts.status));
  }

  const prefix = opts.cityPrefix?.trim().toLowerCase();
  if (prefix) {
    constraints.push(where("cityLower", ">=", prefix));
    constraints.push(where("cityLower", "<=", prefix + "\uf8ff"));
  }

  const sortField = prefix
    ? "cityLower"
    : opts.sortField || DEFAULT_SORT[opts.entity];
  const sortDir = opts.sortDir || "desc";

  constraints.push(orderBy(sortField, sortDir));
  if (opts.cursor) {
    constraints.push(startAfter(opts.cursor));
  }
  constraints.push(limit(pageSize + 1));

  const q = query(collection(db, opts.entity), ...constraints);
  const snap = await getDocs(q);
  const docs = snap.docs;
  const hasMore = docs.length > pageSize;
  const pageDocs = hasMore ? docs.slice(0, pageSize) : docs;

  return {
    items: pageDocs.map((d) => ({ id: d.id, data: d.data() })),
    lastDoc: pageDocs.length > 0 ? pageDocs[pageDocs.length - 1] : null,
    hasMore,
  };
}

export async function createManualRecord(
  entity: ImportEntity,
  raw: Record<string, string>
): Promise<{ ok: boolean; fieldErrors?: Record<string, string>; error?: string }> {
  const schema =
    entity === "complaints"
      ? complaintSchema
      : entity === "transactions"
      ? transactionSchema
      : entity === "atmLocations"
      ? atmLocationSchema
      : withdrawalSchema;

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] || "_form");
      fieldErrors[key] = issue.message;
    }
    return { ok: false, fieldErrors };
  }

  const mapped = mapEntityToFirestoreDoc(entity, parsed.data, "manual");
  const ref = doc(db, entity, mapped.id);
  const existing = await getDoc(ref);
  if (existing.exists()) {
    return {
      ok: false,
      error: `Duplicate ID: ${entity}/${mapped.id} already exists.`,
    };
  }

  try {
    await setDoc(ref, mapped.data);
    await appendAuditLog("record.create", entity, mapped.id, {
      source: "manual",
    }).catch(() => {});
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Permission denied or write failed.",
    };
  }
}
