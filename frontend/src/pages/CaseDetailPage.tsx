import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  fetchCaseDetail,
  rescoreCase,
  type CaseDetailData,
  type RescoreResult,
} from "../services/caseDetail";
import { computeEvidenceHash } from "../services/reporting";
import { formatINR, formatIST } from "../utils/format";

export function CaseDetailPage() {
  const { complaintId = "" } = useParams();
  const { user, role } = useAuth();
  const canRescore = role === "admin" || role === "investigator";

  const [data, setData] = useState<CaseDetailData | null>(null);
  const [evidenceHash, setEvidenceHash] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [rescoring, setRescoring] = useState(false);
  const [oldScore, setOldScore] = useState<number | null>(null);
  const [rescoreResult, setRescoreResult] = useState<RescoreResult | null>(
    null
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const detail = await fetchCaseDetail(complaintId);
      setData(detail);
      if (detail.complaint) {
        setEvidenceHash(
          await computeEvidenceHash({
            complaint: detail.complaint,
            transactions: detail.transactions,
            latestScore: detail.latestScore,
            alert: detail.alert,
          })
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load case");
    } finally {
      setLoading(false);
    }
  }, [complaintId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleRescore() {
    setOldScore(
      data?.latestScore ? Number(data.latestScore.score ?? 0) : null
    );
    setRescoring(true);
    setRescoreResult(null);
    try {
      const res = await rescoreCase(complaintId);
      setRescoreResult(res);
      if (res.ok) await load();
    } finally {
      setRescoring(false);
    }
  }

  if (loading) {
    return (
      <main className="max-w-5xl mx-auto p-6 text-sm text-slate-400">
        Loading case {complaintId}...
      </main>
    );
  }

  if (error || !data?.complaint) {
    return (
      <main className="max-w-5xl mx-auto p-6 space-y-3">
        <p className="text-sm text-rose-300">
          {error || `Complaint ${complaintId} not found.`}
        </p>
        <Link to="/records" className="text-xs text-sky-400 hover:underline">
          Back to Records
        </Link>
      </main>
    );
  }

  const c = data.complaint;

  return (
    <main className="max-w-5xl mx-auto p-6 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-sky-400">{c.id}</p>
          <h1 className="text-xl font-bold text-white">
            {String(c.crimeType || "Case Detail")}
          </h1>
          <p className="text-sm text-slate-400">
            {formatINR(Number(c.amount || 0))} · {String(c.victimCity || "")},{" "}
            {String(c.victimState || "")} · Status: {String(c.status || "")} ·{" "}
            {formatIST(c.reportedAt)}
          </p>
        </div>
        <div className="flex gap-2 print:hidden">
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-200 hover:bg-slate-800"
          >
            Print Intelligence Report
          </button>
          {canRescore && (
            <button
              type="button"
              disabled={rescoring}
              onClick={handleRescore}
              className="rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 px-4 py-2 text-xs font-medium text-white"
            >
              {rescoring ? "Re-scoring..." : "Re-score this case"}
            </button>
          )}
        </div>
      </header>

      {rescoreResult && (
        <div
          className={`rounded-lg border p-3 text-xs ${
            rescoreResult.ok
              ? "border-emerald-500/30 bg-emerald-950/30 text-emerald-200"
              : "border-rose-500/30 bg-rose-950/40 text-rose-200"
          }`}
        >
          {rescoreResult.ok
            ? `Re-scored: ${oldScore !== null ? `old ${oldScore} → ` : ""}new ${rescoreResult.score} (${rescoreResult.band})`
            : rescoreResult.error}
        </div>
      )}

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-white">
          Latest Risk Score & Reasons
        </h2>
        {!data.latestScore ? (
          <p className="text-xs text-slate-400">
            No risk score computed yet.
          </p>
        ) : (
          <div className="space-y-2 text-xs">
            <p className="text-white font-bold">
              Score: {Number(data.latestScore.score)} / 100 (
              {String(data.latestScore.band).toUpperCase()})
            </p>
            <p className="text-slate-400">
              Predicted Hotspot: {String(data.latestScore.hotspotCity || "—")}{" "}
              {Number(data.latestScore.latitude || 0) !== 0
                ? `(${data.latestScore.latitude}, ${data.latestScore.longitude})`
                : "(no ATM coordinates)"}
            </p>
            <ul className="list-disc pl-4 text-slate-300 space-y-1">
              {((data.latestScore.reasons as string[]) || []).map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-white">
          Transaction Chain (Time Order)
        </h2>
        {data.transactions.length === 0 ? (
          <p className="text-xs text-slate-400">No transactions imported yet.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {data.transactions.map((t, idx) => {
              let gapMin: number | null = null;
              if (idx > 0 && t.txnAt?.toDate && data.transactions[idx - 1].txnAt?.toDate) {
                gapMin = Math.round(
                  (t.txnAt.toDate().getTime() -
                    data.transactions[idx - 1].txnAt.toDate().getTime()) /
                    60000
                );
              }
              return (
                <div
                  key={t.id}
                  className="rounded-lg border border-slate-800 bg-slate-950 p-3 flex flex-wrap justify-between gap-2"
                >
                  <div>
                    <span className="font-mono text-sky-300">{t.id}</span> ·{" "}
                    {String(t.fromAccountMasked)} → {String(t.toAccountMasked)} ·{" "}
                    {String(t.channel)} · {String(t.city)}
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-white font-medium">
                      {formatINR(Number(t.amount || 0))}
                    </span>
                    <span className="text-slate-400">{formatIST(t.txnAt)}</span>
                    {gapMin !== null && gapMin < 60 && (
                      <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] text-amber-300">
                        +{gapMin}m (&lt;60m)
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-white">
          Related Withdrawals
        </h2>
        {data.withdrawals.length === 0 ? (
          <p className="text-xs text-slate-400">No withdrawals linked yet.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {data.withdrawals.map((w) => (
              <div
                key={w.id}
                className="rounded-lg border border-slate-800 bg-slate-950 p-3 flex justify-between"
              >
                <span>
                  {w.id} · ATM {String(w.atmId)} · {String(w.accountMasked)}
                </span>
                <span>
                  {formatINR(Number(w.amount || 0))} · {formatIST(w.withdrawnAt)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-white">Alerts & Timeline</h2>
        {!data.alert ? (
          <p className="text-xs text-slate-400">
            No alerts for this complaint yet.
          </p>
        ) : (
          <div className="text-xs text-slate-300 space-y-1">
            <p>
              <Link to="/alerts" className="font-mono text-sky-400 hover:underline">
                {data.alert.id}
              </Link>{" "}
              · Status: {String(data.alert.status)} · Score:{" "}
              {Number(data.alert.riskScore)}
            </p>
            <p className="text-slate-400">
              SLA Due: {formatIST(data.alert.slaDueAt)}
            </p>
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-2">
        <h2 className="text-sm font-semibold text-white">Import Provenance</h2>
        {!data.importProvenance ? (
          <p className="text-xs text-slate-400">
            {c.importId === "manual"
              ? "Created via manual entry."
              : "No import provenance recorded."}
          </p>
        ) : (
          <p className="text-xs text-slate-300">
            File: {String(data.importProvenance.fileName)} · Imported by:{" "}
            {String(data.importProvenance.importedBy)} ·{" "}
            {formatIST(data.importProvenance.createdAt)}
          </p>
        )}
      </section>

      <footer className="rounded-xl border border-slate-800 bg-slate-950 p-4 text-[11px] text-slate-400 space-y-1">
        <p>
          Generated by: {user?.email || "unknown"} · {formatIST(new Date())}
        </p>
        <p className="font-mono break-all">
          SHA-256 Evidence Hash: {evidenceHash || "computing..."}
        </p>
        <p>
          Verify: Recompute SHA-256 over the canonical JSON of complaint,
          transactions, latestScore, and alert; any mismatch indicates tampering.
        </p>
      </footer>
    </main>
  );
}
