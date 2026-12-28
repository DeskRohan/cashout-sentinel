import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
  type DocumentData,
  type Query,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { appendAuditLog } from "./audit";

export type ExportEntity = "complaints" | "transactions" | "alerts" | "riskScores";

const HEADERS: Record<ExportEntity, string[]> = {
  complaints: ["id", "crimeType", "amount", "victimCity", "victimState", "status"],
  transactions: ["id", "complaintId", "fromAccountMasked", "toAccountMasked", "amount", "channel", "city"],
  alerts: ["id", "complaintId", "hotspotCity", "riskScore", "band", "status"],
  riskScores: ["id", "complaintId", "runId", "score", "band", "hotspotCity", "latitude", "longitude"],
};

export function toCsvString(entity: ExportEntity, rows: Record<string, unknown>[]): string {
  const cols = HEADERS[entity];
  const headerLine = cols.join(",");
  if (rows.length === 0) return headerLine + "\n";
  const lines = rows.map((r) =>
    cols
      .map((c) => {
        const raw = String(r[c] ?? "");
        const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
        const str = safe.replace(/"/g, '""');
        return str.includes(",") || str.includes('"') ? `"${str}"` : str;
      })
      .join(",")
  );
  return [headerLine, ...lines].join("\n") + "\n";
}

export async function exportEntityRecords(
  entity: ExportEntity,
  format: "csv" | "json",
  onProgress?: (count: number) => void
): Promise<{ count: number; content: string }> {
  const allRows: Record<string, unknown>[] = [];
  let cursor: QueryDocumentSnapshot<DocumentData> | null = null;
  const PAGE = 200;

  while (true) {
    const q: Query<DocumentData> = cursor
      ? query(collection(db, entity), orderBy("__name__"), startAfter(cursor), limit(PAGE))
      : query(collection(db, entity), orderBy("__name__"), limit(PAGE));
    const snap: QuerySnapshot<DocumentData> = await getDocs(q);
    if (snap.empty) break;

    snap.docs.forEach((d) => {
      allRows.push({ id: d.id, ...d.data() });
    });
    onProgress?.(allRows.length);

    if (snap.docs.length < PAGE) break;
    cursor = snap.docs[snap.docs.length - 1];
  }

  const content =
    format === "json"
      ? JSON.stringify(allRows, null, 2)
      : toCsvString(entity, allRows);

  await appendAuditLog("report.export", entity, format, {
    count: allRows.length,
  }).catch(() => {});

  return { count: allRows.length, content };
}

export function triggerDownload(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function computeEvidenceHash(payload: unknown): Promise<string> {
  const json = JSON.stringify(payload);
  const data = new TextEncoder().encode(json);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}
