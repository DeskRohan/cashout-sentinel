import { useState } from "react";
import {
  exportEntityRecords,
  triggerDownload,
  type ExportEntity,
} from "../services/reporting";

const ENTITIES: { key: ExportEntity; label: string }[] = [
  { key: "complaints", label: "Complaints" },
  { key: "transactions", label: "Transactions (Masked)" },
  { key: "alerts", label: "Alerts" },
  { key: "riskScores", label: "Hotspots / Risk Scores" },
];

export function ReportsPage() {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleExport(entity: ExportEntity, format: "csv" | "json") {
    setBusy(true);
    setStatus(`Exporting ${entity}...`);
    try {
      const res = await exportEntityRecords(entity, format, (n) =>
        setStatus(`Fetched ${n} ${entity} rows...`)
      );
      const mime =
        format === "json" ? "application/json" : "text/csv;charset=utf-8;";
      triggerDownload(`${entity}-export.${format}`, res.content, mime);
      setStatus(`${res.count} rows exported (${entity}.${format})`);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : "Export failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="max-w-4xl mx-auto p-6 space-y-6">
      <header>
        <h1 className="text-xl font-bold text-white">Reports & Exports</h1>
        <p className="text-sm text-slate-400">
          Cursor-paginated CSV/JSON exports from Firestore (accounts masked).
        </p>
      </header>

      {status && (
        <div className="rounded-lg border border-slate-700 bg-slate-900 p-3 text-xs text-sky-300">
          {status}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {ENTITIES.map((e) => (
          <div
            key={e.key}
            className="rounded-xl border border-slate-800 bg-slate-900 p-4 space-y-3"
          >
            <h2 className="text-sm font-semibold text-white">{e.label}</h2>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleExport(e.key, "csv")}
                className="rounded bg-sky-600 hover:bg-sky-500 disabled:opacity-50 px-3 py-1.5 text-xs text-white"
              >
                Export CSV
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleExport(e.key, "json")}
                className="rounded border border-slate-700 hover:bg-slate-800 disabled:opacity-50 px-3 py-1.5 text-xs text-slate-200"
              >
                Export JSON
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
