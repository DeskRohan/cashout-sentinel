import { app } from "../lib/firebase";

export interface ScoringHealth {
  ok: boolean;
  status?: string;
  firestore?: string;
  error?: string;
}

export function isEmulatorMode(): boolean {
  return import.meta.env.DEV && import.meta.env.VITE_USE_EMULATORS === "true";
}

export function getFirebaseProjectId(): string {
  return app.options.projectId || "(not configured)";
}

export async function fetchScoringHealth(): Promise<ScoringHealth> {
  const baseUrl =
    import.meta.env.VITE_SCORING_API_URL || "http://localhost:8000";
  try {
    const res = await fetch(`${baseUrl.replace(/\/$/, "")}/health`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg =
        data?.detail?.message ||
        data?.detail?.firestore ||
        `HTTP ${res.status}`;
      return { ok: false, error: msg };
    }
    return {
      ok: data.status === "ok" && data.firestore === "connected",
      status: data.status,
      firestore: data.firestore,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Scoring service unreachable",
    };
  }
}
