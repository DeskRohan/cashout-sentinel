import Papa from "papaparse";
import {
  collection,
  doc,
  documentId,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
} from "firebase/firestore";
import { z } from "zod";
import { auth, db } from "../lib/firebase";
import { appendAuditLog } from "./audit";
import {
  atmLocationSchema,
  complaintSchema,
  CSV_TEMPLATES,
  maskAccount,
  transactionSchema,
  withdrawalSchema,
} from "./schemas";

export type ImportEntity = keyof typeof CSV_TEMPLATES;
export type ComplaintRow = z.infer<typeof complaintSchema>;
export type TransactionRow = z.infer<typeof transactionSchema>;
export type AtmLocationRow = z.infer<typeof atmLocationSchema>;
export type WithdrawalRow = z.infer<typeof withdrawalSchema>;
export type AnyImportRow =
  | ComplaintRow
  | TransactionRow
  | AtmLocationRow
  | WithdrawalRow;

export interface CsvParseResult<T = AnyImportRow> {
  headerError?: string;
  valid: T[];
  failed: { row: number; reason: string }[];
  maskingApplied?: boolean;
}

export interface ImportRecord {
  id: string;
  fileName: string;
  sha256: string;
  entity: string;
  totalRows: number;
  insertedRows: number;
  skippedRows: number;
  importedBy: string;
  createdAt?: Timestamp;
}

export interface ImportExecutionResult {
  ok: boolean;
  inserted: number;
  skipped: number;
  failedChunk?: number;
  error?: string;
}

const ENTITY_SCHEMAS: Record<ImportEntity, z.ZodTypeAny> = {
  complaints: complaintSchema,
  transactions: transactionSchema,
  atmLocations: atmLocationSchema,
  withdrawals: withdrawalSchema,
};

const ENTITY_ID_FIELD: Record<ImportEntity, string> = {
  complaints: "complaintId",
  transactions: "txnId",
  atmLocations: "atmId",
  withdrawals: "withdrawalId",
};

export function downloadTemplateCsv(entity: ImportEntity): void {
  const header = CSV_TEMPLATES[entity].join(",") + "\n";
  const blob = new Blob([header], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${entity}-template.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function computeSha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function parseEntityCsv(
  entity: ImportEntity,
  csvText: string
): CsvParseResult {
  const parsed = Papa.parse<Record<string, string>>(csvText, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  const fields = parsed.meta.fields || [];
  const expected = CSV_TEMPLATES[entity];
  const missing = expected.filter((col) => !fields.includes(col));
  if (missing.length > 0) {
    return {
      headerError: `Missing required header(s): ${missing.join(", ")}`,
      valid: [],
      failed: [],
    };
  }

  const schema = ENTITY_SCHEMAS[entity];
  const idField = ENTITY_ID_FIELD[entity];
  const valid: AnyImportRow[] = [];
  const failed: { row: number; reason: string }[] = [];
  const seenIds = new Set<string>();
  let maskingApplied = false;

  parsed.data.forEach((raw, idx) => {
    const rowNum = idx + 2;
    const res = schema.safeParse(raw);
    if (!res.success) {
      const msg = res.error.issues
        .map((i) => `${i.path.join(".")}: ${i.message}`)
        .join("; ");
      failed.push({ row: rowNum, reason: msg });
      return;
    }
    const rowData = res.data as Record<string, unknown>;
    const rowId = String(rowData[idField]);
    if (seenIds.has(rowId)) {
      failed.push({
        row: rowNum,
        reason: `Duplicate ${idField} in file: ${rowId}`,
      });
      return;
    }
    seenIds.add(rowId);

    if (entity === "transactions" || entity === "withdrawals") {
      maskingApplied = true;
    }
    valid.push(res.data as AnyImportRow);
  });

  return { valid, failed, maskingApplied };
}

export function parseComplaintsCsv(csvText: string): CsvParseResult<ComplaintRow> {
  return parseEntityCsv("complaints", csvText) as CsvParseResult<ComplaintRow>;
}

export async function findExistingIds(
  collectionName: string,
  ids: string[]
): Promise<Set<string>> {
  const existing = new Set<string>();
  const unique = Array.from(new Set(ids.filter(Boolean)));
  const chunkSize = 30;
  for (let i = 0; i < unique.length; i += chunkSize) {
    const chunk = unique.slice(i, i + chunkSize);
    const q = query(
      collection(db, collectionName),
      where(documentId(), "in", chunk)
    );
    const snap = await getDocs(q);
    snap.forEach((d) => existing.add(d.id));
  }
  return existing;
}

export async function validateReferentialIntegrity(
  entity: ImportEntity,
  parsed: CsvParseResult
): Promise<CsvParseResult> {
  if (parsed.headerError || parsed.valid.length === 0) return parsed;

  if (entity === "transactions") {
    const rows = parsed.valid as TransactionRow[];
    const complaintIds = rows.map((r) => r.complaintId).filter(Boolean);
    const existingComplaints =
      complaintIds.length > 0
        ? await findExistingIds("complaints", complaintIds)
        : new Set<string>();

    const valid: TransactionRow[] = [];
    const failed = [...parsed.failed];
    rows.forEach((r, idx) => {
      if (r.complaintId && !existingComplaints.has(r.complaintId)) {
        failed.push({
          row: idx + 2,
          reason: `Unknown complaintId: ${r.complaintId}`,
        });
      } else {
        valid.push(r);
      }
    });
    return { ...parsed, valid, failed };
  }

  if (entity === "withdrawals") {
    const rows = parsed.valid as WithdrawalRow[];
    const atmIds = rows.map((r) => r.atmId);
    const existingAtms = await findExistingIds("atmLocations", atmIds);

    const valid: WithdrawalRow[] = [];
    const failed = [...parsed.failed];
    rows.forEach((r, idx) => {
      if (!existingAtms.has(r.atmId)) {
        failed.push({
          row: idx + 2,
          reason: `Unknown atmId: ${r.atmId}`,
        });
      } else {
        valid.push(r);
      }
    });
    return { ...parsed, valid, failed };
  }

  return parsed;
}

export function mapEntityToFirestoreDoc(
  entity: ImportEntity,
  row: AnyImportRow,
  importId: string
): { id: string; data: Record<string, unknown> } {
  if (entity === "complaints") {
    const r = row as ComplaintRow;
    return {
      id: r.complaintId,
      data: {
        reportedAt: Timestamp.fromDate(new Date(r.reportedAt)),
        crimeType: r.crimeType,
        amount: r.amount,
        victimCity: r.victimCity,
        victimState: r.victimState,
        cityLower: r.victimCity.toLowerCase(),
        status: r.status,
        importId,
        createdAt: serverTimestamp(),
      },
    };
  }
  if (entity === "transactions") {
    const r = row as TransactionRow;
    return {
      id: r.txnId,
      data: {
        complaintId: r.complaintId || null,
        fromAccountMasked: maskAccount(r.fromAccount),
        toAccountMasked: maskAccount(r.toAccount),
        amount: r.amount,
        channel: r.channel,
        txnAt: Timestamp.fromDate(new Date(r.txnAt)),
        city: r.city,
        cityLower: r.city.toLowerCase(),
        importId,
        createdAt: serverTimestamp(),
      },
    };
  }
  if (entity === "atmLocations") {
    const r = row as AtmLocationRow;
    return {
      id: r.atmId,
      data: {
        bank: r.bank,
        city: r.city,
        state: r.state,
        cityLower: r.city.toLowerCase(),
        latitude: r.latitude,
        longitude: r.longitude,
        importId,
        createdAt: serverTimestamp(),
      },
    };
  }
  const r = row as WithdrawalRow;
  return {
    id: r.withdrawalId,
    data: {
      atmId: r.atmId,
      accountMasked: maskAccount(r.account),
      amount: r.amount,
      withdrawnAt: Timestamp.fromDate(new Date(r.withdrawnAt)),
      linkedComplaintId: r.linkedComplaintId || null,
      importId,
      createdAt: serverTimestamp(),
    },
  };
}

export async function importEntityBatch(
  entity: ImportEntity,
  rows: AnyImportRow[],
  fileName: string,
  sha256: string
): Promise<ImportExecutionResult> {
  const user = auth.currentUser;
  if (!user) {
    return { ok: false, inserted: 0, skipped: 0, error: "Not authenticated" };
  }

  const idField = ENTITY_ID_FIELD[entity];
  const ids = rows.map((r) => String((r as Record<string, unknown>)[idField]));
  const existingIds = await findExistingIds(entity, ids);
  const toInsert = rows.filter(
    (r) => !existingIds.has(String((r as Record<string, unknown>)[idField]))
  );
  const skipped = rows.length - toInsert.length;

  const importRef = doc(collection(db, "imports"));
  const importId = importRef.id;

  const CHUNK_SIZE = 400;
  let inserted = 0;

  for (let i = 0; i < toInsert.length; i += CHUNK_SIZE) {
    const chunkIndex = Math.floor(i / CHUNK_SIZE) + 1;
    const chunk = toInsert.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const row of chunk) {
      const mapped = mapEntityToFirestoreDoc(entity, row, importId);
      batch.set(doc(db, entity, mapped.id), mapped.data);
    }
    try {
      await batch.commit();
      inserted += chunk.length;
    } catch (err) {
      return {
        ok: false,
        inserted,
        skipped,
        failedChunk: chunkIndex,
        error: err instanceof Error ? err.message : "Batch commit failed",
      };
    }
  }

  const metaBatch = writeBatch(db);
  metaBatch.set(importRef, {
    fileName,
    sha256,
    entity,
    totalRows: rows.length,
    insertedRows: inserted,
    skippedRows: skipped,
    importedBy: user.uid,
    createdAt: serverTimestamp(),
  });
  await metaBatch.commit();

  await appendAuditLog(`import.${entity}`, "imports", importId, {
    fileName,
    insertedRows: inserted,
    skippedRows: skipped,
  }).catch(() => {});

  return { ok: true, inserted, skipped };
}

export async function listImports(): Promise<ImportRecord[]> {
  const q = query(collection(db, "imports"), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<ImportRecord, "id">),
  }));
}
