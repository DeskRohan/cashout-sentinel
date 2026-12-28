import { useCallback, useEffect, useState, type FormEvent } from "react";
import { LottieState } from "../components/LottieState";
import { RiskBadge } from "../components/RiskBadge";
import { TableSkeleton } from "../components/Skeleton";
import { useAuth } from "../context/AuthContext";
import {
  addAlertNote,
  ALLOWED_TRANSITIONS,
  getAlertDetail,
  isOverdue,
  listAlerts,
  transitionAlert,
  type AlertItem,
  type AlertNote,
  type AlertStatus,
} from "../services/alerts";
import { formatINR, formatIST } from "../utils/format";

export function AlertsPage() {
  const { role } = useAuth();
  const isStaff = role === "admin" || role === "investigator";
  const isBankOfficer = role === "bankOfficer";
  const canNote = isStaff || isBankOfficer;

  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [bandFilter, setBandFilter] = useState("");
  const [cityFilter, setCityFilter] = useState("");
  const [sortBy, setSortBy] = useState<"riskScore" | "slaDueAt">("riskScore");

  const [selected, setSelected] = useState<AlertItem | null>(null);
  const [detail, setDetail] = useState<{
    complaint: Record<string, unknown> | null;
    reasons: string[];
    notes: AlertNote[];
  } | null>(null);
  const [assignee, setAssignee] = useState("");
  const [noteText, setNoteText] = useState("");
  const [actionError, setActionError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const items = await listAlerts({
        status: statusFilter || undefined,
        band: bandFilter || undefined,
        city: cityFilter || undefined,
        sortBy,
      });
      setAlerts(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load alerts");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, bandFilter, cityFilter, sortBy]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function openDetail(alert: AlertItem) {
    setSelected(alert);
    setActionError("");
    setDetail(await getAlertDetail(alert));
  }

  async function handleTransition(next: AlertStatus) {
    if (!selected) return;
    setActionError("");
    try {
      await transitionAlert(selected, next, assignee.trim() || undefined);
      await refresh();
      const updated = { ...selected, status: next };
      setSelected(updated);
      setDetail(await getAlertDetail(updated));
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Transition failed"
      );
    }
  }

  async function handleAddNote(e: FormEvent) {
    e.preventDefault();
    if (!selected || !noteText.trim()) return;
    setActionError("");
    try {
      await addAlertNote(selected.id, noteText);
      setNoteText("");
      setDetail(await getAlertDetail(selected));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to add note");
    }
  }

  const allowedNext = selected ? ALLOWED_TRANSITIONS[selected.status] || [] : [];

  return (
    <main className="max-w-7xl mx-auto p-6 space-y-5">
      <header>
        <h1 className="text-xl font-bold text-[#1A1F1C]">Alert Centre</h1>
        <p className="text-xs text-[#5A645E]">
          State-machine workflow with SLA tracking and audit trail.
        </p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-1.5 text-xs text-[#1A1F1C]"
        >
          <option value="">All statuses</option>
          <option value="open">open</option>
          <option value="acknowledged">acknowledged</option>
          <option value="assigned">assigned</option>
          <option value="escalated">escalated</option>
          <option value="resolved">resolved</option>
        </select>

        <select
          aria-label="Filter by band"
          value={bandFilter}
          onChange={(e) => setBandFilter(e.target.value)}
          className="rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-1.5 text-xs text-[#1A1F1C]"
        >
          <option value="">All bands</option>
          <option value="critical">critical</option>
          <option value="high">high</option>
          <option value="medium">medium</option>
          <option value="low">low</option>
        </select>

        <input
          type="text"
          placeholder="Filter by city..."
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-1.5 text-xs text-[#1A1F1C]"
        />

        <select
          aria-label="Sort alerts"
          value={sortBy}
          onChange={(e) =>
            setSortBy(e.target.value as "riskScore" | "slaDueAt")
          }
          className="rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-1.5 text-xs text-[#1A1F1C]"
        >
          <option value="riskScore">Sort: Highest Score</option>
          <option value="slaDueAt">Sort: Earliest SLA</option>
        </select>
      </section>

      {error && (
        <div className="rounded-[6px] border border-[#B3261E]/30 bg-[#B3261E]/10 p-3 text-xs text-[#B3261E]">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="lg:col-span-2">
          {loading ? (
            <TableSkeleton rows={5} />
          ) : alerts.length === 0 ? (
            <div className="rounded-[6px] border border-[#E3E0D5] bg-white topo-bg p-8 text-center space-y-2">
              <LottieState type="shield" size={56} />
              <p className="text-xs text-[#5A645E]">
                No alerts yet. Run scoring on open complaints to generate alerts.
              </p>
            </div>
          ) : (
            <div className="rounded-[6px] border border-[#E3E0D5] bg-white overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E3E0D5] bg-[#F7F6F0] text-[#5A645E] uppercase">
                  <tr>
                    <th className="px-4 py-3">Alert / City</th>
                    <th className="px-4 py-3">Risk</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">SLA Due (IST)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E3E0D5]">
                  {alerts.map((a) => {
                    const overdue = isOverdue(a.slaDueAt, a.status);
                    return (
                      <tr
                        key={a.id}
                        onClick={() => openDetail(a)}
                        className="cursor-pointer hover:bg-[#F7F6F0]"
                      >
                        <td className="px-4 py-3">
                          <div className="font-mono text-[#1F3D2B] font-medium">
                            {a.id}
                          </div>
                          <div className="text-[#5A645E]">{a.hotspotCity}</div>
                        </td>
                        <td className="px-4 py-3">
                          <RiskBadge band={a.band} score={a.riskScore} />
                        </td>
                        <td className="px-4 py-3 text-[#1A1F1C] capitalize">
                          {a.status}
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <div className="text-[#1A1F1C]">
                            {formatIST(a.slaDueAt)}
                          </div>
                          {overdue && (
                            <span className="inline-block mt-0.5 rounded-[4px] bg-[#B3261E]/10 border border-[#B3261E]/30 px-1.5 py-0.5 text-[10px] font-semibold text-[#B3261E]">
                              OVERDUE
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <aside className="rounded-[6px] border border-[#E3E0D5] bg-white p-4 space-y-4">
          <h2 className="text-sm font-semibold text-[#1A1F1C]">Alert Detail</h2>
          {!selected ? (
            <p className="text-xs text-[#5A645E]">
              Select an alert to inspect reasons, timeline, and actions.
            </p>
          ) : (
            <div className="space-y-4 text-xs">
              <div>
                <p className="font-mono text-[#1F3D2B] font-medium">
                  {selected.id}
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <RiskBadge band={selected.band} score={selected.riskScore} />
                  <span className="text-[#5A645E]">{selected.hotspotCity}</span>
                </div>
                <p className="text-[#5A645E] mt-1">
                  Status:{" "}
                  <span className="text-[#1A1F1C] font-medium capitalize">
                    {selected.status}
                  </span>
                  {selected.assignedTo ? ` · Assigned: ${selected.assignedTo}` : ""}
                </p>
              </div>

              {detail?.complaint && (
                <div className="border-t border-[#E3E0D5] pt-2">
                  <p className="text-[#5A645E]">Linked Complaint:</p>
                  <p className="text-[#1A1F1C] font-medium tabular-nums">
                    {String(detail.complaint.crimeType || "")} ·{" "}
                    {formatINR(Number(detail.complaint.amount || 0))}
                  </p>
                </div>
              )}

              {detail && detail.reasons.length > 0 && (
                <div className="border-t border-[#E3E0D5] pt-2 space-y-1">
                  <p className="text-[#5A645E]">Risk Reasons:</p>
                  <ul className="list-disc pl-4 text-[#1A1F1C] space-y-0.5">
                    {detail.reasons.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="border-t border-[#E3E0D5] pt-2 space-y-1 text-[#5A645E] tabular-nums">
                <p>Timeline:</p>
                {selected.createdAt && <p>Created: {formatIST(selected.createdAt)}</p>}
                {selected.acknowledgedAt && (
                  <p>
                    Acknowledged by {selected.acknowledgedBy}:{" "}
                    {formatIST(selected.acknowledgedAt)}
                  </p>
                )}
                {selected.assignedAt && (
                  <p>
                    Assigned by {selected.assignedBy}:{" "}
                    {formatIST(selected.assignedAt)}
                  </p>
                )}
                {selected.escalatedAt && (
                  <p>
                    Escalated by {selected.escalatedBy}:{" "}
                    {formatIST(selected.escalatedAt)}
                  </p>
                )}
                {selected.resolvedAt && (
                  <p>
                    Resolved by {selected.resolvedBy}:{" "}
                    {formatIST(selected.resolvedAt)}
                  </p>
                )}
              </div>

              {actionError && (
                <div className="rounded-[6px] border border-[#B3261E]/30 bg-[#B3261E]/10 p-2 text-[#B3261E]">
                  {actionError}
                </div>
              )}

              {(isStaff || isBankOfficer) && allowedNext.length > 0 && (
                <div className="border-t border-[#E3E0D5] pt-3 space-y-2">
                  {isStaff && allowedNext.includes("assigned") && (
                    <input
                      type="text"
                      placeholder="Assignee UID (optional, defaults to you)"
                      value={assignee}
                      onChange={(e) => setAssignee(e.target.value)}
                      className="w-full rounded-[6px] border border-[#E3E0D5] bg-white px-2.5 py-1.5 text-[#1A1F1C]"
                    />
                  )}
                  <div className="flex flex-wrap gap-2">
                    {allowedNext.map((next) => {
                      if (isBankOfficer && next !== "acknowledged") return null;
                      return (
                        <button
                          key={next}
                          type="button"
                          onClick={() => handleTransition(next)}
                          className="rounded-[6px] bg-[#1F3D2B] hover:bg-[#173021] px-2.5 py-1 text-white capitalize transition-colors duration-150"
                        >
                          {next}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {canNote && (
                <form
                  onSubmit={handleAddNote}
                  className="border-t border-[#E3E0D5] pt-3 space-y-2"
                >
                  <input
                    type="text"
                    placeholder="Add investigation note..."
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    className="w-full rounded-[6px] border border-[#E3E0D5] bg-white px-2.5 py-1.5 text-[#1A1F1C]"
                  />
                  <button
                    type="submit"
                    className="rounded-[6px] border border-[#E3E0D5] bg-white hover:bg-[#F7F6F0] px-2.5 py-1 text-[#1A1F1C]"
                  >
                    Add Note
                  </button>
                </form>
              )}

              {detail && detail.notes.length > 0 && (
                <div className="border-t border-[#E3E0D5] pt-2 space-y-1">
                  <p className="text-[#5A645E]">Notes:</p>
                  {detail.notes.map((n) => (
                    <div
                      key={n.id}
                      className="rounded-[6px] border border-[#E3E0D5] bg-[#F7F6F0] p-2 text-[#1A1F1C]"
                    >
                      <p>{n.text}</p>
                      <p className="text-[10px] text-[#5A645E] mt-0.5">
                        {n.authorUid} · {formatIST(n.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
