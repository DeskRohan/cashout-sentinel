import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { runScoringPipeline } from "../services/scoring";
import {
  DEFAULT_SETTINGS,
  loadGlobalSettings,
  saveGlobalSettings,
  type GlobalSettings,
} from "../services/settings";

export function SettingsPage() {
  const { role } = useAuth();
  const isAdmin = role === "admin";

  const [settings, setSettings] = useState<GlobalSettings>(DEFAULT_SETTINGS);
  const [prevSettings, setPrevSettings] =
    useState<GlobalSettings>(DEFAULT_SETTINGS);
  const [isDefault, setIsDefault] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [error, setError] = useState("");
  const [rescoreMsg, setRescoreMsg] = useState("");

  useEffect(() => {
    loadGlobalSettings()
      .then((res) => {
        setSettings(res.settings);
        setPrevSettings(res.settings);
        setIsDefault(res.isDefault);
      })
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load settings")
      )
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    setError("");
    setSavedMsg("");
    setSaving(true);
    try {
      const res = await saveGlobalSettings(settings, prevSettings);
      if (!res.ok) {
        setError(res.error || "Invalid settings");
        return;
      }
      setPrevSettings(settings);
      setIsDefault(false);
      setSavedMsg("Settings saved - re-run scoring to apply");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    if (!isAdmin) return;
    if (!window.confirm("Reset all thresholds and weights to documented defaults?")) {
      return;
    }
    const defaults = structuredClone(DEFAULT_SETTINGS);
    setSettings(defaults);
    const res = await saveGlobalSettings(defaults, prevSettings);
    if (res.ok) {
      setPrevSettings(defaults);
      setSavedMsg("Settings saved - re-run scoring to apply");
    }
  }

  async function handleRerunScoring() {
    setRescoreMsg("Running scoring...");
    const res = await runScoringPipeline();
    setRescoreMsg(
      res.ok
        ? `Scored ${res.scored ?? 0} complaint(s) · Alerts created: ${res.alertsCreated ?? 0}, updated: ${res.alertsUpdated ?? 0}`
        : res.error || "Scoring failed"
    );
  }

  if (loading) {
    return (
      <main className="max-w-4xl mx-auto p-6 text-sm text-slate-400">
        Loading settings...
      </main>
    );
  }

  return (
    <main className="max-w-4xl mx-auto p-6 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-white">Risk & Alert Settings</h1>
          <p className="text-sm text-slate-400">
            {isDefault
              ? "Using documented defaults (settings/global not saved yet)."
              : "Loaded from settings/global in Firestore."}
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={handleReset}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-800"
          >
            Reset to documented defaults
          </button>
        )}
      </header>

      {!isAdmin && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-950/30 p-3 text-xs text-amber-200">
          Read-only view. Only administrators can modify settings.
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-200">
          {error}
        </div>
      )}

      {savedMsg && (
        <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/30 p-3 text-xs text-emerald-200 flex flex-wrap items-center justify-between gap-3">
          <span>{savedMsg}</span>
          <button
            type="button"
            onClick={handleRerunScoring}
            className="rounded bg-sky-600 hover:bg-sky-500 px-3 py-1 text-white"
          >
            Re-run scoring
          </button>
        </div>
      )}

      {rescoreMsg && (
        <p className="text-xs text-sky-300">{rescoreMsg}</p>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block text-slate-300 mb-1">Alert Threshold (0–100)</label>
            <input
              type="number"
              disabled={!isAdmin}
              value={settings.alertThreshold}
              onChange={(e) =>
                setSettings({ ...settings, alertThreshold: Number(e.target.value) })
              }
              className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-white disabled:opacity-60"
            />
          </div>
          <div>
            <label className="block text-slate-300 mb-1">SLA Hours</label>
            <input
              type="number"
              disabled={!isAdmin}
              value={settings.slaHours}
              onChange={(e) =>
                setSettings({ ...settings, slaHours: Number(e.target.value) })
              }
              className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-white disabled:opacity-60"
            />
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-3 text-xs">
          <h2 className="text-sm font-semibold text-white">
            Band Cut-Offs (low &lt; medium &lt; high &lt; critical)
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {(["low", "medium", "high", "critical"] as const).map((band) => (
              <div key={band}>
                <label className="block text-slate-300 mb-1 capitalize">
                  {band}
                </label>
                <input
                  type="number"
                  disabled={!isAdmin}
                  value={settings.bandCutoffs[band]}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      bandCutoffs: {
                        ...settings.bandCutoffs,
                        [band]: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-white disabled:opacity-60"
                />
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-3 text-xs">
          <h2 className="text-sm font-semibold text-white">
            Risk Rule Weights (0–100)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(
              Object.keys(settings.weights) as (keyof GlobalSettings["weights"])[]
            ).map((key) => (
              <div key={key}>
                <label className="block text-slate-300 mb-1 font-mono">
                  {key}
                </label>
                <input
                  type="number"
                  disabled={!isAdmin}
                  value={settings.weights[key]}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      weights: {
                        ...settings.weights,
                        [key]: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-white disabled:opacity-60"
                />
              </div>
            ))}
          </div>
        </section>

        {isAdmin && (
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 px-5 py-2 text-sm font-medium text-white"
          >
            {saving ? "Saving..." : "Save Settings"}
          </button>
        )}
      </form>
    </main>
  );
}
