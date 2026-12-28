import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { appendAuditLog } from "./audit";
import { computeSha256 } from "./csvImport";

export interface ApiKeyRecord {
  id: string;
  name: string;
  createdBy: string;
  revokedAt: Timestamp | null;
  lastUsedAt: Timestamp | null;
}

export async function createApiKey(name: string): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error("Not authenticated");
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  const rawKey =
    "cs_" +
    Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  const keyHash = await computeSha256(rawKey);

  const ref = await addDoc(collection(db, "apiKeys"), {
    name: name.trim(),
    keyHash,
    createdBy: user.uid,
    revokedAt: null,
    lastUsedAt: null,
    createdAt: serverTimestamp(),
  });
  await appendAuditLog("apikey.create", "apiKeys", ref.id, { name });
  return rawKey;
}

export async function listApiKeys(): Promise<ApiKeyRecord[]> {
  const q = query(collection(db, "apiKeys"), orderBy("createdAt", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<ApiKeyRecord, "id">),
  }));
}

export async function revokeApiKey(id: string): Promise<void> {
  await updateDoc(doc(db, "apiKeys", id), { revokedAt: serverTimestamp() });
  await appendAuditLog("apikey.revoke", "apiKeys", id, {});
}

export async function loadWebhookSettings(): Promise<{
  webhookUrl: string;
  webhookSecret: string;
}> {
  const snap = await getDoc(doc(db, "settings", "integrations"));
  if (!snap.exists()) return { webhookUrl: "", webhookSecret: "" };
  const d = snap.data();
  return {
    webhookUrl: String(d.webhookUrl || ""),
    webhookSecret: String(d.webhookSecret || ""),
  };
}

export async function saveWebhookSettings(
  webhookUrl: string,
  webhookSecret: string
): Promise<void> {
  await setDoc(doc(db, "settings", "integrations"), {
    webhookUrl: webhookUrl.trim(),
    webhookSecret: webhookSecret.trim(),
    updatedAt: serverTimestamp(),
  });
  await appendAuditLog("settings.integrations.update", "settings", "integrations", {
    configured: Boolean(webhookUrl.trim()),
  });
}
