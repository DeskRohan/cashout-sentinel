import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import { appendAuditLog } from "./audit";

export type AlertStatus =
  | "new"
  | "open"
  | "acknowledged"
  | "assigned"
  | "escalated"
  | "resolved";

export const ALLOWED_TRANSITIONS: Record<AlertStatus, AlertStatus[]> = {
  new: ["acknowledged"],
  open: ["acknowledged"],
  acknowledged: ["assigned", "escalated", "resolved"],
  assigned: ["escalated", "resolved"],
  escalated: ["resolved"],
  resolved: [],
};

export interface AlertItem {
  id: string;
  complaintId: string;
  hotspotCity: string;
  latitude: number;
  longitude: number;
  riskScore: number;
  band: string;
  status: AlertStatus;
  assignedTo: string | null;
  slaDueAt?: Timestamp;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  acknowledgedAt?: Timestamp;
  acknowledgedBy?: string;
  assignedAt?: Timestamp;
  assignedBy?: string;
  escalatedAt?: Timestamp;
  escalatedBy?: string;
  resolvedAt?: Timestamp;
  resolvedBy?: string;
}

export interface AlertNote {
  id: string;
  alertId: string;
  authorUid: string;
  text: string;
  createdAt?: Timestamp;
}

export function isOverdue(
  slaDueAt: Timestamp | undefined,
  status: AlertStatus
): boolean {
  if (status === "resolved" || !slaDueAt) return false;
  return slaDueAt.toDate().getTime() < Date.now();
}

export async function listAlerts(opts: {
  status?: string;
  band?: string;
  city?: string;
  sortBy?: "riskScore" | "slaDueAt";
}): Promise<AlertItem[]> {
  const sortField = opts.sortBy || "riskScore";
  const dir = sortField === "slaDueAt" ? "asc" : "desc";
  const q = query(
    collection(db, "alerts"),
    orderBy(sortField, dir),
    limit(100)
  );
  const snap = await getDocs(q);
  const cityLower = opts.city?.trim().toLowerCase() || "";

  return snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as Omit<AlertItem, "id">) }))
    .filter((a) => {
      if (opts.status && a.status !== opts.status) return false;
      if (opts.band && a.band !== opts.band) return false;
      if (cityLower && !a.hotspotCity.toLowerCase().includes(cityLower))
        return false;
      return true;
    });
}

export async function getAlertDetail(alert: AlertItem): Promise<{
  complaint: Record<string, unknown> | null;
  reasons: string[];
  notes: AlertNote[];
}> {
  const [compSnap, scoresSnap, notesSnap] = await Promise.all([
    getDoc(doc(db, "complaints", alert.complaintId)),
    getDocs(
      query(
        collection(db, "riskScores"),
        where("complaintId", "==", alert.complaintId),
        limit(1)
      )
    ),
    getDocs(
      query(
        collection(db, "alertNotes"),
        where("alertId", "==", alert.id),
        limit(50)
      )
    ),
  ]);

  const reasons =
    (scoresSnap.docs[0]?.data()?.reasons as string[] | undefined) || [];
  const notes = notesSnap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<AlertNote, "id">),
  }));

  return {
    complaint: compSnap.exists() ? compSnap.data() : null,
    reasons,
    notes,
  };
}

export async function transitionAlert(
  alert: AlertItem,
  nextStatus: AlertStatus,
  assignedTo?: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error("Not authenticated");
  const allowed = ALLOWED_TRANSITIONS[alert.status] || [];
  if (!allowed.includes(nextStatus)) {
    throw new Error(`Illegal transition: ${alert.status} -> ${nextStatus}`);
  }

  const update: Record<string, unknown> = {
    status: nextStatus,
    updatedAt: serverTimestamp(),
  };
  if (nextStatus === "acknowledged") {
    update.acknowledgedAt = serverTimestamp();
    update.acknowledgedBy = user.uid;
  } else if (nextStatus === "assigned") {
    update.assignedTo = assignedTo || user.uid;
    update.assignedAt = serverTimestamp();
    update.assignedBy = user.uid;
  } else if (nextStatus === "escalated") {
    update.escalatedAt = serverTimestamp();
    update.escalatedBy = user.uid;
  } else if (nextStatus === "resolved") {
    update.resolvedAt = serverTimestamp();
    update.resolvedBy = user.uid;
  }

  await updateDoc(doc(db, "alerts", alert.id), update);
  await appendAuditLog(`alert.${nextStatus}`, "alerts", alert.id, {
    from: alert.status,
    to: nextStatus,
    assignedTo: update.assignedTo ?? null,
  });
}

export async function addAlertNote(
  alertId: string,
  text: string
): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error("Not authenticated");
  const trimmed = text.trim();
  if (!trimmed) return;

  await addDoc(collection(db, "alertNotes"), {
    alertId,
    authorUid: user.uid,
    text: trimmed,
    createdAt: serverTimestamp(),
  });
  await appendAuditLog("alert.note", "alerts", alertId, {
    length: trimmed.length,
  });
}
