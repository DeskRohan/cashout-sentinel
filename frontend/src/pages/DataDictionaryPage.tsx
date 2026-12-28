import { Link } from "react-router-dom";

interface ColumnSpec {
  name: string;
  type: string;
  required: boolean;
  format: string;
}

const DICTIONARY: Record<string, ColumnSpec[]> = {
  complaints: [
    { name: "complaintId", type: "string", required: true, format: "Unique business ID (e.g. NCRP ID)" },
    { name: "reportedAt", type: "timestamp", required: true, format: "YYYY-MM-DDTHH:MM:SSZ" },
    { name: "crimeType", type: "string", required: true, format: "Non-empty category name" },
    { name: "amount", type: "number", required: true, format: "INR > 0 (e.g. 25000)" },
    { name: "victimCity", type: "string", required: true, format: "City name" },
    { name: "victimState", type: "string", required: true, format: "State name" },
    { name: "status", type: "enum", required: false, format: "open | under_review | closed (default: open)" },
  ],
  transactions: [
    { name: "txnId", type: "string", required: true, format: "Unique transaction ID" },
    { name: "complaintId", type: "string", required: false, format: "Linked complaintId or empty" },
    { name: "fromAccount", type: "string", required: true, format: "Min 4 chars (masked on storage)" },
    { name: "toAccount", type: "string", required: true, format: "Min 4 chars (masked on storage)" },
    { name: "amount", type: "number", required: true, format: "INR > 0" },
    { name: "channel", type: "string", required: true, format: "UPI | IMPS | NEFT | RTGS | Card" },
    { name: "txnAt", type: "timestamp", required: true, format: "YYYY-MM-DDTHH:MM:SSZ" },
    { name: "city", type: "string", required: true, format: "City name" },
  ],
  atmLocations: [
    { name: "atmId", type: "string", required: true, format: "Unique ATM terminal ID" },
    { name: "bank", type: "string", required: true, format: "Bank name" },
    { name: "city", type: "string", required: true, format: "City name" },
    { name: "state", type: "string", required: true, format: "State name" },
    { name: "latitude", type: "number", required: true, format: "-90 to 90" },
    { name: "longitude", type: "number", required: true, format: "-180 to 180" },
  ],
  withdrawals: [
    { name: "withdrawalId", type: "string", required: true, format: "Unique withdrawal ID" },
    { name: "atmId", type: "string", required: true, format: "ATM terminal ID" },
    { name: "account", type: "string", required: true, format: "Min 4 chars (masked on storage)" },
    { name: "amount", type: "number", required: true, format: "INR > 0" },
    { name: "withdrawnAt", type: "timestamp", required: true, format: "YYYY-MM-DDTHH:MM:SSZ" },
    { name: "linkedComplaintId", type: "string", required: false, format: "Linked complaintId or empty" },
  ],
};

export function DataDictionaryPage() {
  return (
    <main className="max-w-5xl mx-auto p-6 space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white">Data Dictionary</h1>
          <p className="text-sm text-slate-400">
            Expected CSV columns, types, and formats (no sample records).
          </p>
        </div>
        <Link
          to="/data"
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
        >
          Back to Data
        </Link>
      </header>

      {Object.entries(DICTIONARY).map(([entity, cols]) => (
        <section
          key={entity}
          className="rounded-xl border border-slate-800 bg-slate-900 overflow-hidden"
        >
          <h2 className="px-4 py-3 text-sm font-semibold text-sky-400 border-b border-slate-800">
            {entity}
          </h2>
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 text-slate-400 uppercase">
              <tr>
                <th className="px-4 py-2">Column</th>
                <th className="px-4 py-2">Type</th>
                <th className="px-4 py-2">Required</th>
                <th className="px-4 py-2">Format</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {cols.map((c) => (
                <tr key={c.name}>
                  <td className="px-4 py-2 font-mono text-white">{c.name}</td>
                  <td className="px-4 py-2 text-slate-300">{c.type}</td>
                  <td className="px-4 py-2 text-slate-300">
                    {c.required ? "Yes" : "Optional"}
                  </td>
                  <td className="px-4 py-2 text-slate-400">{c.format}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </main>
  );
}
