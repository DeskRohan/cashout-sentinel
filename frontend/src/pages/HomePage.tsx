import { useEffect, useState } from "react";
import {
  fetchScoringHealth,
  getFirebaseProjectId,
  isEmulatorMode,
  type ScoringHealth,
} from "../services/health";

export function HomePage() {
  const [health, setHealth] = useState<ScoringHealth | null>(null);
  const [loading, setLoading] = useState(true);

  const emulatorMode = isEmulatorMode();
  const projectId = getFirebaseProjectId();

  useEffect(() => {
    let active = true;
    fetchScoringHealth().then((result) => {
      if (active) {
        setHealth(result);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <div className="w-full max-w-lg rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-lg space-y-5">
        <header>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">
            SIH26184 · MHA / I4C
          </p>
          <h1 className="text-2xl font-bold text-white mt-1">
            CashOut Sentinel
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Predictive cash-withdrawal hotspot intelligence for cybercrime
            complaints.
          </p>
        </header>

        <section className="space-y-3 border-t border-slate-800 pt-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-slate-400">Firebase Mode</span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                emulatorMode
                  ? "bg-amber-500/10 text-amber-300 border border-amber-500/30"
                  : "bg-emerald-500/10 text-emerald-300 border border-emerald-500/30"
              }`}
            >
              {emulatorMode ? "Emulator Suite (Local)" : "Real Firebase Project"}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400">Project ID</span>
            <code className="text-xs text-slate-200 bg-slate-800 px-2 py-0.5 rounded">
              {projectId}
            </code>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400">Scoring Service Health</span>
            {loading ? (
              <span className="text-xs text-slate-400">Checking...</span>
            ) : health?.ok ? (
              <span className="rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 px-2.5 py-0.5 text-xs font-medium">
                OK · Firestore {health.firestore}
              </span>
            ) : (
              <span className="rounded-full bg-rose-500/10 text-rose-300 border border-rose-500/30 px-2.5 py-0.5 text-xs font-medium">
                Error
              </span>
            )}
          </div>

          {!loading && !health?.ok && (
            <div className="rounded-lg border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-200">
              Scoring service unavailable:{" "}
              {health?.error || "Unknown error"}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
