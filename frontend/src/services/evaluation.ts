import { getIdToken } from "./auth";

export interface EvaluationMetrics {
  status: "ok" | "insufficient_data";
  totalLabels: number;
  minRequired: number;
  precision?: number;
  recall?: number;
  falseAlarmRate?: number;
  avgLeadTimeMinutes?: number | null;
  confusion: { tp: number; fp: number; fn: number; tn: number };
  perBandHitRate?: Record<string, number>;
}

export async function fetchEvaluationMetrics(): Promise<EvaluationMetrics> {
  const baseUrl = (
    import.meta.env.VITE_SCORING_API_URL || "http://localhost:8000"
  ).replace(/\/$/, "");
  const token = await getIdToken();
  const res = await fetch(`${baseUrl}/evaluation/metrics`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    throw new Error(`Evaluation failed (${res.status})`);
  }
  return res.json();
}
