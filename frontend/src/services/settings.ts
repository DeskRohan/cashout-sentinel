import { doc, getDoc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "../lib/firebase";
import { appendAuditLog } from "./audit";

export interface GlobalSettings {
  alertThreshold: number;
  slaHours: number;
  bandCutoffs: {
    low: number;
    medium: number;
    high: number;
    critical: number;
  };
  weights: {
    rapid_layering: number;
    mule_hops: number;
    velocity: number;
    night_hours: number;
    amount_anomaly: number;
    repeat_beneficiary: number;
    geo_distance: number;
    complaint_linkage: number;
  };
}

export const DEFAULT_SETTINGS: GlobalSettings = {
  alertThreshold: 70,
  slaHours: 4,
  bandCutoffs: { low: 0, medium: 40, high: 70, critical: 85 },
  weights: {
    rapid_layering: 20,
    mule_hops: 20,
    velocity: 15,
    night_hours: 10,
    amount_anomaly: 15,
    repeat_beneficiary: 15,
    geo_distance: 15,
    complaint_linkage: 20,
  },
};

export function validateSettings(s: GlobalSettings): {
  ok: boolean;
  error?: string;
} {
  if (s.alertThreshold < 0 || s.alertThreshold > 100) {
    return { ok: false, error: "Alert threshold must be between 0 and 100." };
  }
  if (s.slaHours < 1) {
    return { ok: false, error: "SLA hours must be >= 1." };
  }
  const { low, medium, high, critical } = s.bandCutoffs;
  if (!(low < medium && medium < high && high < critical)) {
    return {
      ok: false,
      error: "Band cut-offs must satisfy low < medium < high < critical.",
    };
  }
  for (const [k, v] of Object.entries(s.weights)) {
    if (v < 0 || v > 100) {
      return { ok: false, error: `Weight ${k} must be between 0 and 100.` };
    }
  }
  return { ok: true };
}

export async function loadGlobalSettings(): Promise<{
  settings: GlobalSettings;
  isDefault: boolean;
}> {
  const snap = await getDoc(doc(db, "settings", "global"));
  if (!snap.exists()) {
    return { settings: structuredClone(DEFAULT_SETTINGS), isDefault: true };
  }
  const d = snap.data();
  return {
    settings: {
      alertThreshold: Number(d.alertThreshold ?? DEFAULT_SETTINGS.alertThreshold),
      slaHours: Number(d.slaHours ?? DEFAULT_SETTINGS.slaHours),
      bandCutoffs: { ...DEFAULT_SETTINGS.bandCutoffs, ...(d.bandCutoffs || {}) },
      weights: { ...DEFAULT_SETTINGS.weights, ...(d.weights || {}) },
    },
    isDefault: false,
  };
}

export async function saveGlobalSettings(
  next: GlobalSettings,
  prev: GlobalSettings
): Promise<{ ok: boolean; error?: string }> {
  const check = validateSettings(next);
  if (!check.ok) return check;

  await setDoc(doc(db, "settings", "global"), {
    ...next,
    updatedAt: serverTimestamp(),
  });
  await appendAuditLog("settings.update", "settings", "global", {
    old: prev,
    new: next,
  }).catch(() => {});
  return { ok: true };
}
