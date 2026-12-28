import { useEffect, useState, type FormEvent } from "react";
import {
  createApiKey,
  listApiKeys,
  loadWebhookSettings,
  revokeApiKey,
  saveWebhookSettings,
  type ApiKeyRecord,
} from "../services/integrations";
import { formatIST } from "../utils/format";

export function IntegrationsPage() {
  const [keys, setKeys] = useState<ApiKeyRecord[]>([]);
  const [keyName, setKeyName] = useState("");
  const [newKeyOnce, setNewKeyOnce] = useState("");
  const [webhookUrl, setWebhookUrl] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [status, setStatus] = useState("");

  async function refresh() {
    const [k, wh] = await Promise.all([listApiKeys(), loadWebhookSettings()]);
    setKeys(k);
    setWebhookUrl(wh.webhookUrl);
    setWebhookSecret(wh.webhookSecret);
  }

  useEffect(() => {
    refresh().catch(() => {});
  }, []);

  async function handleCreateKey(e: FormEvent) {
    e.preventDefault();
    if (!keyName.trim()) return;
    const raw = await createApiKey(keyName);
    setNewKeyOnce(raw);
    setKeyName("");
    await refresh();
  }

  async function handleSaveWebhook(e: FormEvent) {
    e.preventDefault();
    await saveWebhookSettings(webhookUrl, webhookSecret);
    setStatus("Webhook settings saved.");
  }

  return (
    <main className="max-w-4xl mx-auto p-6 space-y-6">
      <header>
        <h1 className="text-xl font-bold text-white">Integrations & API Keys</h1>
        <p className="text-sm text-slate-400">
          Live NCRP / bank / ATM feeds require an official data-sharing agreement
          with I4C/banks; this API + CSV import are the ready connectors for that
          day.
        </p>
      </header>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-4">
        <h2 className="text-sm font-semibold text-white">Ingestion API Keys</h2>
        <form onSubmit={handleCreateKey} className="flex gap-2">
          <input
            type="text"
            required
            placeholder="Key name (e.g. ncrp-bridge)"
            value={keyName}
            onChange={(e) => setKeyName(e.target.value)}
            className="flex-1 rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-white"
          />
          <button
            type="submit"
            className="rounded bg-sky-600 hover:bg-sky-500 px-4 py-1.5 text-xs font-medium text-white"
          >
            Generate Key
          </button>
        </form>

        {newKeyOnce && (
          <div className="rounded-lg border border-amber-500/40 bg-amber-950/40 p-3 text-xs text-amber-200 space-y-1">
            <p className="font-semibold">Copy this key now (shown once):</p>
            <code className="block break-all font-mono text-white">
              {newKeyOnce}
            </code>
          </div>
        )}

        {keys.length === 0 ? (
          <p className="text-xs text-slate-400">No API keys created yet.</p>
        ) : (
          <div className="space-y-2 text-xs">
            {keys.map((k) => (
              <div
                key={k.id}
                className="flex items-center justify-between rounded border border-slate-800 bg-slate-950 p-3"
              >
                <div>
                  <span className="font-semibold text-white">{k.name}</span> ·{" "}
                  <span className="text-slate-400">
                    Last used: {formatIST(k.lastUsedAt)}
                  </span>
                </div>
                {k.revokedAt ? (
                  <span className="text-rose-400">Revoked</span>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      await revokeApiKey(k.id);
                      await refresh();
                    }}
                    className="rounded border border-slate-700 px-2.5 py-1 text-slate-300 hover:bg-slate-800"
                  >
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-slate-800 bg-slate-900 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-white">
            Critical Alert Webhook
          </h2>
          <span className="text-xs text-slate-400">
            {webhookUrl ? "Webhook: configured" : "Webhook: not configured"}
          </span>
        </div>

        <form onSubmit={handleSaveWebhook} className="space-y-3 text-xs">
          <input
            type="url"
            placeholder="https://example.org/webhook"
            value={webhookUrl}
            onChange={(e) => setWebhookUrl(e.target.value)}
            className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-white"
          />
          <input
            type="password"
            placeholder="HMAC signing secret"
            value={webhookSecret}
            onChange={(e) => setWebhookSecret(e.target.value)}
            className="w-full rounded border border-slate-700 bg-slate-950 px-3 py-1.5 text-white"
          />
          <button
            type="submit"
            className="rounded bg-sky-600 hover:bg-sky-500 px-4 py-1.5 text-white"
          >
            Save Webhook
          </button>
        </form>
        {status && <p className="text-xs text-emerald-300">{status}</p>}
      </section>
    </main>
  );
}
