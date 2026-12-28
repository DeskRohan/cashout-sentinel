import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { listImports, type ImportRecord } from "../services/csvImport";

export function ImportHistoryPage() {
  const [imports, setImports] = useState<ImportRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    listImports()
      .then(setImports)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load imports")
      )
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="max-w-5xl mx-auto p-6 space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Import History</h1>
          <p className="text-sm text-slate-400">
            Audit trail of CSV imports recorded in Firestore.
          </p>
        </div>
        <Link
          to="/data"
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
        >
          Back to Data
        </Link>
      </header>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      <section className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden">
        {loading ? (
          <p className="p-6 text-sm text-slate-400">Loading imports...</p>
        ) : imports.length === 0 ? (
          <p className="p-6 text-sm text-slate-400">No imports recorded yet.</p>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-slate-400 uppercase">
              <tr>
                <th className="px-4 py-3">File</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Total</th>
                <th className="px-4 py-3">Inserted</th>
                <th className="px-4 py-3">Skipped</th>
                <th className="px-4 py-3">SHA-256</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {imports.map((imp) => (
                <tr key={imp.id}>
                  <td className="px-4 py-3 text-white">{imp.fileName}</td>
                  <td className="px-4 py-3 text-slate-300">{imp.entity}</td>
                  <td className="px-4 py-3 text-slate-300">{imp.totalRows}</td>
                  <td className="px-4 py-3 text-emerald-300">
                    {imp.insertedRows}
                  </td>
                  <td className="px-4 py-3 text-amber-300">{imp.skippedRows}</td>
                  <td className="px-4 py-3 font-mono text-slate-400">
                    {imp.sha256.slice(0, 12)}...
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </main>
  );
}
