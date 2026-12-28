import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import {
  fetchScoringHealth,
  getFirebaseProjectId,
  isEmulatorMode,
  type ScoringHealth,
} from "../services/health";
import {
  runScoringPipeline,
  type ScoringRunResponse,
} from "../services/scoring";

export function HomePage() {
  const { role } = useAuth();
  const canRunScoring = role === "admin" || role === "investigator";

  const [health, setHealth] = useState<ScoringHealth | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<ScoringRunResponse | null>(null);

  const emulatorMode = isEmulatorMode();
  const projectId = getFirebaseProjectId();

  async function handleRunScoring() {
    setRunning(true);
    setRunResult(null);
    try {
      setRunResult(await runScoringPipeline());
    } finally {
      setRunning(false);
    }
  }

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
    <main className="max-w-3xl mx-auto p-6">
      <div className="rounded-[6px] border border-[#E3E0D5] bg-white p-6 space-y-5">
        <header>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B08D3C]">
            SIH26184 · MHA / I4C
          </p>
          <h1 className="text-xl font-bold text-[#1A1F1C] mt-1">
            CashOut Sentinel
          </h1>
          <p className="text-xs text-[#5A645E] mt-1">
            Predictive cash-withdrawal hotspot intelligence for cybercrime
            complaints.
          </p>
        </header>

        <section className="space-y-3 border-t border-[#E3E0D5] pt-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-[#5A645E]">Firebase Mode</span>
            <span className="rounded-[4px] border border-[#E3E0D5] bg-[#F7F6F0] px-2 py-0.5 font-medium text-[#1F3D2B]">
              {emulatorMode ? "Emulator Suite (Local)" : "Real Firebase Project"}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#5A645E]">Project ID</span>
            <code className="text-[#1A1F1C] bg-[#F7F6F0] border border-[#E3E0D5] px-2 py-0.5 rounded-[4px]">
              {projectId}
            </code>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-[#5A645E]">Scoring Service Health</span>
            {loading ? (
              <span className="text-[#5A645E]">Checking...</span>
            ) : health?.ok ? (
              <span className="rounded-[4px] border border-[#2E7D4F]/30 bg-[#2E7D4F]/10 px-2 py-0.5 font-semibold text-[#2E7D4F]">
                OK · Firestore {health.firestore}
              </span>
            ) : (
              <span className="rounded-[4px] border border-[#B3261E]/30 bg-[#B3261E]/10 px-2 py-0.5 font-semibold text-[#B3261E]">
                Error
              </span>
            )}
          </div>

          {!loading && !health?.ok && (
            <div className="rounded-[6px] border border-[#B3261E]/30 bg-[#B3261E]/10 p-3 text-[#B3261E]">
              Scoring service unavailable: {health?.error || "Unknown error"}
            </div>
          )}
        </section>

        {canRunScoring && (
          <section className="border-t border-[#E3E0D5] pt-4 space-y-3">
            <button
              type="button"
              disabled={running}
              onClick={handleRunScoring}
              className="w-full rounded-[6px] bg-[#1F3D2B] hover:bg-[#173021] disabled:opacity-50 px-4 py-2 text-xs font-medium text-white transition-colors duration-150"
            >
              {running ? "Running Scoring..." : "Run Scoring"}
            </button>

            {runResult && (
              <div
                className={`rounded-[6px] border p-3 text-xs ${
                  runResult.ok
                    ? "border-[#2E7D4F]/30 bg-[#2E7D4F]/10 text-[#2E7D4F]"
                    : runResult.waking
                    ? "border-[#B7791F]/30 bg-[#B7791F]/10 text-[#B7791F]"
                    : "border-[#B3261E]/30 bg-[#B3261E]/10 text-[#B3261E]"
                }`}
              >
                {runResult.ok ? (
                  runResult.status === "nothing_to_score" ? (
                    "Nothing to score (no open complaints)."
                  ) : (
                    `Scored ${runResult.scored} complaint(s) · Alerts created: ${runResult.alertsCreated}, updated: ${runResult.alertsUpdated}.`
                  )
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <span>{runResult.error}</span>
                    {runResult.waking && (
                      <button
                        type="button"
                        onClick={handleRunScoring}
                        className="rounded-[4px] border border-[#B7791F]/40 px-2 py-0.5 text-xs"
                      >
                        Retry
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
