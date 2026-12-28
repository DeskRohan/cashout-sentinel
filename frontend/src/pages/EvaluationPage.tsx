import { useEffect, useState } from "react";
import {
  fetchEvaluationMetrics,
  type EvaluationMetrics,
} from "../services/evaluation";

export function EvaluationPage() {
  const [data, setData] = useState<EvaluationMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchEvaluationMetrics()
      .then(setData)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load metrics")
      )
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="max-w-4xl mx-auto p-6 space-y-6">
      <header>
        <h1 className="text-xl font-bold text-white">Model & Rule Evaluation</h1>
        <p className="text-sm text-slate-400">
          Computed strictly from labelled outcomes in Firestore (linked withdrawals + alert labels).
        </p>
      </header>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-slate-400">Computing evaluation metrics...</p>
      ) : data?.status === "insufficient_data" ? (
        <div className="rounded-xl border border-amber-500/30 bg-amber-950/30 p-5 space-y-2">
          <p className="text-sm font-semibold text-amber-200">
            Insufficient labelled data: {data.totalLabels} of {data.minRequired}
          </p>
          <p className="text-xs text-amber-300/80">
            Confusion counts so far — TP: {data.confusion.tp}, FP:{" "}
            {data.confusion.fp}, FN: {data.confusion.fn}, TN: {data.confusion.tn}
          </p>
        </div>
      ) : data ? (
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <MetricCard label="Precision" value={`${((data.precision ?? 0) * 100).toFixed(1)}%`} />
          <MetricCard label="Recall" value={`${((data.recall ?? 0) * 100).toFixed(1)}%`} />
          <MetricCard label="False Alarm Rate" value={`${((data.falseAlarmRate ?? 0) * 100).toFixed(1)}%`} />
          <MetricCard
            label="Avg Lead Time"
            value={data.avgLeadTimeMinutes != null ? `${data.avgLeadTimeMinutes} min` : "—"}
          />
        </section>
      ) : null}
    </main>
  );
}

function MetricCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="text-lg font-bold text-white mt-1">{value}</p>
    </div>
  );
}
