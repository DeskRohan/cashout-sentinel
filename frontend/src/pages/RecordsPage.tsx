import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import type { DocumentData, QueryDocumentSnapshot } from "firebase/firestore";
import { LottieState } from "../components/LottieState";
import { TableSkeleton } from "../components/Skeleton";
import { useAuth } from "../context/AuthContext";
import type { ImportEntity } from "../services/csvImport";
import {
  createManualRecord,
  getRecordById,
  queryRecordsPage,
  type RecordItem,
} from "../services/records";
import { CSV_TEMPLATES } from "../services/schemas";
import { formatINR, formatIST } from "../utils/format";

const ENTITIES: ImportEntity[] = [
  "complaints",
  "transactions",
  "atmLocations",
  "withdrawals",
];

export function RecordsPage() {
  const { role } = useAuth();
  const canWrite = role === "admin" || role === "investigator";

  const [entity, setEntity] = useState<ImportEntity>("complaints");
  const [items, setItems] = useState<RecordItem[]>([]);
  const [lastDoc, setLastDoc] =
    useState<QueryDocumentSnapshot<DocumentData> | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [idLookup, setIdLookup] = useState("");
  const [cityPrefix, setCityPrefix] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  const [selected, setSelected] = useState<RecordItem | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadPage = useCallback(
    async (cursor: QueryDocumentSnapshot<DocumentData> | null = null) => {
      setLoading(true);
      setError("");
      try {
        if (idLookup.trim()) {
          const found = await getRecordById(entity, idLookup.trim());
          setItems(found ? [found] : []);
          setLastDoc(null);
          setHasMore(false);
        } else {
          const res = await queryRecordsPage({
            entity,
            cursor,
            status: statusFilter || undefined,
            cityPrefix: cityPrefix || undefined,
            sortDir,
          });
          setItems((prev) => (cursor ? [...prev, ...res.items] : res.items));
          setLastDoc(res.lastDoc);
          setHasMore(res.hasMore);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load records");
      } finally {
        setLoading(false);
      }
    },
    [entity, idLookup, cityPrefix, statusFilter, sortDir]
  );

  useEffect(() => {
    loadPage(null);
  }, [loadPage]);

  async function handleManualSubmit(e: FormEvent) {
    e.preventDefault();
    setFieldErrors({});
    setFormError("");
    setSubmitting(true);
    try {
      const res = await createManualRecord(entity, formValues);
      if (!res.ok) {
        if (res.fieldErrors) setFieldErrors(res.fieldErrors);
        if (res.error) setFormError(res.error);
        return;
      }
      setShowAdd(false);
      setFormValues({});
      await loadPage(null);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="max-w-7xl mx-auto p-6 space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#1A1F1C]">Records</h1>
          <p className="text-xs text-[#5A645E]">
            Paginated Firestore records with exact ID lookup and city prefix
            search.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setShowAdd(true);
            setFieldErrors({});
            setFormError("");
          }}
          className="rounded-[6px] bg-[#1F3D2B] hover:bg-[#173021] px-3 py-1.5 text-xs font-medium text-white"
        >
          Add {entity.slice(0, -1)} Manually
        </button>
      </header>

      <div className="flex flex-wrap gap-2 border-b border-[#E3E0D5] pb-3">
        {ENTITIES.map((ent) => (
          <button
            key={ent}
            type="button"
            onClick={() => {
              setEntity(ent);
              setSelected(null);
              setIdLookup("");
              setCityPrefix("");
              setStatusFilter("");
            }}
            className={`rounded-[6px] px-3 py-1.5 text-xs font-medium ${
              entity === ent
                ? "bg-[#1F3D2B] text-white"
                : "bg-white text-[#1A1F1C] border border-[#E3E0D5] hover:bg-[#F7F6F0]"
            }`}
          >
            {ent}
          </button>
        ))}
      </div>

      <section className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <input
          type="text"
          placeholder="Exact Document ID..."
          value={idLookup}
          onChange={(e) => setIdLookup(e.target.value)}
          className="rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-1.5 text-xs text-[#1A1F1C]"
        />
        <input
          type="text"
          placeholder="City prefix (cityLower)..."
          value={cityPrefix}
          disabled={Boolean(idLookup.trim())}
          onChange={(e) => setCityPrefix(e.target.value)}
          className="rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-1.5 text-xs text-[#1A1F1C] disabled:opacity-50"
        />
        {entity === "complaints" && (
          <select
            aria-label="Filter by status"
            value={statusFilter}
            disabled={Boolean(idLookup.trim())}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-1.5 text-xs text-[#1A1F1C] disabled:opacity-50"
          >
            <option value="">All statuses</option>
            <option value="open">open</option>
            <option value="under_review">under_review</option>
            <option value="closed">closed</option>
          </select>
        )}
        <select
          aria-label="Sort direction"
          value={sortDir}
          onChange={(e) => setSortDir(e.target.value as "asc" | "desc")}
          className="rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-1.5 text-xs text-[#1A1F1C]"
        >
          <option value="desc">Newest / Z–A</option>
          <option value="asc">Oldest / A–Z</option>
        </select>
      </section>

      {error && (
        <div className="rounded-[6px] border border-[#B3261E]/30 bg-[#B3261E]/10 p-3 text-xs text-[#B3261E]">
          {error}
        </div>
      )}

      {loading && items.length === 0 ? (
        <TableSkeleton rows={5} />
      ) : items.length === 0 ? (
        <div className="rounded-[6px] border border-[#E3E0D5] bg-white topo-bg p-8 text-center space-y-3">
          <LottieState type="shield" size={56} />
          <p className="text-sm text-[#1A1F1C]">
            No {entity} yet - import a CSV or add one manually
          </p>
          <div className="flex justify-center gap-3">
            <Link
              to="/data"
              className="rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-1.5 text-xs text-[#1A1F1C] hover:bg-[#F7F6F0]"
            >
              Import CSV
            </Link>
            <button
              type="button"
              onClick={() => setShowAdd(true)}
              className="rounded-[6px] bg-[#1F3D2B] hover:bg-[#173021] px-3 py-1.5 text-xs text-white"
            >
              Add Manually
            </button>
          </div>
        </div>
      ) : (
        <section className="rounded-[6px] border border-[#E3E0D5] bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E3E0D5] bg-[#F7F6F0] text-[#5A645E] uppercase">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Summary</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3">Timestamp (IST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3E0D5]">
              {items.map((item) => (
                <tr
                  key={item.id}
                  onClick={() => setSelected(item)}
                  className="cursor-pointer hover:bg-[#F7F6F0]"
                >
                  <td className="px-4 py-3 font-mono text-[#1F3D2B] font-medium">
                    {item.id}
                  </td>
                  <td className="px-4 py-3 text-[#1A1F1C]">
                    {item.data.crimeType ||
                      item.data.channel ||
                      item.data.bank ||
                      item.data.atmId ||
                      "—"}{" "}
                    · {item.data.victimCity || item.data.city || ""}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-[#1A1F1C]">
                    {formatINR(item.data.amount)}
                  </td>
                  <td className="px-4 py-3 tabular-nums text-[#5A645E]">
                    {formatIST(
                      item.data.reportedAt ||
                        item.data.txnAt ||
                        item.data.withdrawnAt ||
                        item.data.createdAt
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {hasMore && (
        <div className="flex justify-center">
          <button
            type="button"
            disabled={loading}
            onClick={() => loadPage(lastDoc)}
            className="rounded-[6px] border border-[#E3E0D5] bg-white px-4 py-1.5 text-xs text-[#1A1F1C] hover:bg-[#F7F6F0]"
          >
            {loading ? "Loading..." : "Load Next Page"}
          </button>
        </div>
      )}

      {selected && (
        <aside className="rounded-[6px] border border-[#E3E0D5] bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#1A1F1C]">
              Detail: {selected.id}
            </h2>
            <div className="flex gap-3">
              {entity === "complaints" && (
                <Link
                  to={`/cases/${selected.id}`}
                  className="text-xs text-[#1F3D2B] font-medium hover:underline"
                >
                  Open Case Detail
                </Link>
              )}
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-xs text-[#5A645E] hover:text-[#1A1F1C]"
              >
                Close
              </button>
            </div>
          </div>
          <pre className="text-xs text-[#1A1F1C] overflow-x-auto bg-[#F7F6F0] border border-[#E3E0D5] p-3 rounded-[6px]">
            {JSON.stringify(selected.data, null, 2)}
          </pre>
        </aside>
      )}

      {showAdd && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <form
            onSubmit={handleManualSubmit}
            className="w-full max-w-lg rounded-[6px] border border-[#E3E0D5] bg-white p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-[#1A1F1C]">
                Add {entity} Record
              </h2>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="text-xs text-[#5A645E] hover:text-[#1A1F1C]"
              >
                Cancel
              </button>
            </div>

            {!canWrite && (
              <p className="text-xs text-[#B7791F]">
                Note: Your role ({role}) is read-only; Security Rules will deny
                writes.
              </p>
            )}

            {formError && (
              <div className="rounded-[6px] border border-[#B3261E]/30 bg-[#B3261E]/10 p-3 text-xs text-[#B3261E]">
                {formError}
              </div>
            )}

            <div className="space-y-3">
              {CSV_TEMPLATES[entity].map((field) => (
                <div key={field}>
                  <label className="block text-xs font-medium text-[#1A1F1C] mb-1">
                    {field}
                  </label>
                  <input
                    type="text"
                    value={formValues[field] || ""}
                    onChange={(e) =>
                      setFormValues((prev) => ({
                        ...prev,
                        [field]: e.target.value,
                      }))
                    }
                    className="w-full rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-1.5 text-xs text-[#1A1F1C]"
                  />
                  {fieldErrors[field] && (
                    <p className="text-xs text-[#B3261E] mt-1">
                      {fieldErrors[field]}
                    </p>
                  )}
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="rounded-[6px] border border-[#E3E0D5] bg-white px-4 py-2 text-xs font-medium text-[#1A1F1C]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-[6px] bg-[#1F3D2B] hover:bg-[#173021] disabled:opacity-50 px-4 py-2 text-xs font-medium text-white"
              >
                {submitting ? "Saving..." : "Save Record"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
