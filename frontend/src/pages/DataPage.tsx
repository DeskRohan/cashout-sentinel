import { useState, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import { LottieState } from "../components/LottieState";
import { useAuth } from "../context/AuthContext";
import {
  computeSha256,
  downloadTemplateCsv,
  findExistingIds,
  importEntityBatch,
  parseEntityCsv,
  validateReferentialIntegrity,
  type CsvParseResult,
  type ImportEntity,
  type ImportExecutionResult,
} from "../services/csvImport";
import { CSV_TEMPLATES } from "../services/schemas";

const ENTITIES = Object.keys(CSV_TEMPLATES) as ImportEntity[];
const ID_FIELD: Record<ImportEntity, string> = {
  complaints: "complaintId",
  transactions: "txnId",
  atmLocations: "atmId",
  withdrawals: "withdrawalId",
};

export function DataPage() {
  const { role } = useAuth();
  const canImport = role === "admin" || role === "investigator";

  const [entity, setEntity] = useState<ImportEntity>("complaints");
  const [fileName, setFileName] = useState("");
  const [sha256, setSha256] = useState("");
  const [preview, setPreview] = useState<CsvParseResult | null>(null);
  const [existingCount, setExistingCount] = useState(0);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportExecutionResult | null>(null);

  async function handleFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    setResult(null);
    if (!file) return;
    setFileName(file.name);
    const text = await file.text();
    const [hash, parsed] = await Promise.all([
      computeSha256(text),
      Promise.resolve(parseEntityCsv(entity, text)),
    ]);
    const checked = await validateReferentialIntegrity(entity, parsed);
    setSha256(hash);
    setPreview(checked);

    if (checked.valid.length > 0) {
      const idField = ID_FIELD[entity];
      const existing = await findExistingIds(
        entity,
        checked.valid.map((r) => String((r as Record<string, unknown>)[idField]))
      );
      setExistingCount(existing.size);
    } else {
      setExistingCount(0);
    }
  }

  async function handleConfirm() {
    if (!preview || preview.valid.length === 0 || !canImport) return;
    setImporting(true);
    setResult(null);
    try {
      const res = await importEntityBatch(entity, preview.valid, fileName, sha256);
      setResult(res);
    } finally {
      setImporting(false);
    }
  }

  return (
    <main className="max-w-5xl mx-auto p-6 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#1A1F1C]">Data Ingestion</h1>
          <p className="text-xs text-[#5A645E]">
            Download header-only CSV templates and import validated records.
          </p>
        </div>
        <div className="flex gap-2 text-xs">
          <Link
            to="/data/dictionary"
            className="rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-1.5 text-[#1A1F1C] hover:bg-[#F7F6F0]"
          >
            Data Dictionary
          </Link>
          <Link
            to="/data/imports"
            className="rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-1.5 text-[#1A1F1C] hover:bg-[#F7F6F0]"
          >
            Import History
          </Link>
        </div>
      </header>

      <section className="rounded-[6px] border border-[#E3E0D5] bg-white p-5 space-y-3">
        <h2 className="text-sm font-semibold text-[#1A1F1C]">
          CSV Templates (Header Only)
        </h2>
        <div className="flex flex-wrap gap-2">
          {ENTITIES.map((ent) => (
            <button
              key={ent}
              type="button"
              onClick={() => downloadTemplateCsv(ent)}
              className="rounded-[6px] border border-[#E3E0D5] bg-[#F7F6F0] hover:bg-[#E3E0D5]/50 px-3 py-1.5 text-xs font-medium text-[#1A1F1C]"
            >
              Download {ent}.csv
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-[6px] border border-[#E3E0D5] bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#1A1F1C]">Import CSV</h2>
          <select
            aria-label="Import entity"
            value={entity}
            onChange={(e) => {
              setEntity(e.target.value as ImportEntity);
              setPreview(null);
              setResult(null);
            }}
            className="rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-1.5 text-xs text-[#1A1F1C]"
          >
            {ENTITIES.map((ent) => (
              <option key={ent} value={ent}>
                {ent}
              </option>
            ))}
          </select>
        </div>

        {!canImport ? (
          <p className="text-xs text-[#B7791F]">
            Only admin or investigator roles can import data.
          </p>
        ) : (
          <div className="rounded-[6px] border border-dashed border-[#E3E0D5] bg-[#F7F6F0]/60 p-4 flex flex-col sm:flex-row items-center gap-4">
            <LottieState type="upload" size={48} />
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={handleFile}
              className="block text-xs text-[#5A645E] file:mr-4 file:rounded-[6px] file:border-0 file:bg-[#1F3D2B] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white hover:file:bg-[#173021]"
            />
          </div>
        )}

        {preview?.headerError && (
          <div className="rounded-[6px] border border-[#B3261E]/30 bg-[#B3261E]/10 p-3 text-xs text-[#B3261E]">
            {preview.headerError}
          </div>
        )}

        {preview && !preview.headerError && (
          <div className="space-y-3 border-t border-[#E3E0D5] pt-4 text-xs">
            {preview.maskingApplied && (
              <div className="rounded-[6px] border border-[#B7791F]/30 bg-[#B7791F]/10 p-2.5 text-[#B7791F]">
                Account numbers will be masked (e.g. ****4821) before writing to
                Firestore. Full account numbers are never stored.
              </div>
            )}

            <div className="flex flex-wrap gap-4 tabular-nums">
              <span className="text-[#2E7D4F] font-medium">
                Valid rows: {preview.valid.length}
              </span>
              <span className="text-[#B7791F] font-medium">
                Already in Firestore (will skip): {existingCount}
              </span>
              <span className="text-[#B3261E] font-medium">
                Failed rows: {preview.failed.length}
              </span>
            </div>

            {preview.failed.length > 0 && (
              <div className="max-h-48 overflow-y-auto rounded-[6px] border border-[#B3261E]/30 bg-[#B3261E]/10 p-3 text-[#B3261E] space-y-1">
                {preview.failed.map((f, i) => (
                  <div key={i}>
                    Row {f.row}: {f.reason}
                  </div>
                ))}
              </div>
            )}

            <button
              type="button"
              disabled={!canImport || importing || preview.valid.length === 0}
              onClick={handleConfirm}
              className="rounded-[6px] bg-[#1F3D2B] hover:bg-[#173021] disabled:opacity-50 px-4 py-2 text-xs font-medium text-white"
            >
              {importing ? "Importing..." : `Confirm ${entity} Import`}
            </button>
          </div>
        )}

        {result && (
          <div
            className={`rounded-[6px] border p-3 text-xs ${
              result.ok
                ? "border-[#2E7D4F]/30 bg-[#2E7D4F]/10 text-[#2E7D4F]"
                : "border-[#B3261E]/30 bg-[#B3261E]/10 text-[#B3261E]"
            }`}
          >
            {result.ok
              ? `Imported ${result.inserted} ${entity} record(s), skipped ${result.skipped} duplicate(s).`
              : `Import failed at chunk ${result.failedChunk ?? "?"} (${result.inserted} landed, ${result.skipped} skipped): ${result.error}`}
          </div>
        )}
      </section>
    </main>
  );
}
