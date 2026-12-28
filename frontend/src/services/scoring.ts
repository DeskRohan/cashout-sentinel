import { collection, getDocs, limit, orderBy, query } from "firebase/firestore";
import { db } from "../lib/firebase";
import { getIdToken } from "./auth";

export interface ScoringRunResponse {
  ok: boolean;
  waking?: boolean;
  status?: string;
  runId?: string;
  scored?: number;
  alertsCreated?: number;
  alertsUpdated?: number;
  usingDefaultSettings?: boolean;
  error?: string;
}

export interface HotspotAggregate {
  key: string;
  hotspotCity: string;
  latitude: number;
  longitude: number;
  complaintCount: number;
  maxScore: number;
  avgScore: number;
}

function scoringBaseUrl(): string {
  return (
    import.meta.env.VITE_SCORING_API_URL || "http://localhost:8000"
  ).replace(/\/$/, "");
}

export async function runScoringPipeline(): Promise<ScoringRunResponse> {
  try {
    const token = await getIdToken();
    const res = await fetch(`${scoringBaseUrl()}/scoring/run`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    if (res.status === 502 || res.status === 503 || res.status === 504) {
      return {
        ok: false,
        waking: true,
        error: "Waking scoring service... please retry in a moment.",
      };
    }
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return {
        ok: false,
        error: data.detail || `Scoring failed (${res.status})`,
      };
    }
    return { ok: true, ...data };
  } catch {
    return {
      ok: false,
      waking: true,
      error: "Waking scoring service (or service offline)... please retry.",
    };
  }
}

export async function getLatestHotspots(): Promise<HotspotAggregate[]> {
  const q = query(
    collection(db, "riskScores"),
    orderBy("computedAt", "desc"),
    limit(200)
  );
  const snap = await getDocs(q);
  if (snap.empty) return [];

  const docs = snap.docs.map((d) => d.data());
  const latestRunId = docs[0].runId;
  const latestDocs = docs.filter((d) => d.runId === latestRunId);

  const groups = new Map<
    string,
    { city: string; lat: number; lng: number; scores: number[] }
  >();

  for (const d of latestDocs) {
    const city = String(d.hotspotCity || "Unknown");
    const lat = Number(d.latitude || 0);
    const lng = Number(d.longitude || 0);
    const gridKey = `${city.toLowerCase()}_${lat.toFixed(2)}_${lng.toFixed(2)}`;
    const existing = groups.get(gridKey);
    const score = Number(d.score || 0);
    if (existing) {
      existing.scores.push(score);
    } else {
      groups.set(gridKey, { city, lat, lng, scores: [score] });
    }
  }

  return Array.from(groups.entries())
    .map(([key, g]) => ({
      key,
      hotspotCity: g.city,
      latitude: g.lat,
      longitude: g.lng,
      complaintCount: g.scores.length,
      maxScore: Math.max(...g.scores),
      avgScore: Math.round(
        g.scores.reduce((a, b) => a + b, 0) / g.scores.length
      ),
    }))
    .sort((a, b) => b.maxScore - a.maxScore);
}
