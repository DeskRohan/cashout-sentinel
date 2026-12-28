import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
  type DocumentData,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { getIdToken } from "./auth";

export interface CaseDetailData {
  complaint: (DocumentData & { id: string }) | null;
  transactions: (DocumentData & { id: string })[];
  withdrawals: (DocumentData & { id: string })[];
  latestScore: (DocumentData & { id: string }) | null;
  alert: (DocumentData & { id: string }) | null;
  importProvenance: (DocumentData & { id: string }) | null;
}

export interface RescoreResult {
  ok: boolean;
  score?: number;
  band?: string;
  reasons?: string[];
  error?: string;
}

export async function fetchCaseDetail(
  complaintId: string
): Promise<CaseDetailData> {
  const compSnap = await getDoc(doc(db, "complaints", complaintId));
  if (!compSnap.exists()) {
    return {
      complaint: null,
      transactions: [],
      withdrawals: [],
      latestScore: null,
      alert: null,
      importProvenance: null,
    };
  }

  const complaint: DocumentData & { id: string } = { id: compSnap.id, ...compSnap.data() };
  const importId = String(complaint.importId || "");

  const [txnsSnap, wdSnap, scoreSnap, alertSnap, impSnap] = await Promise.all([
    getDocs(
      query(
        collection(db, "transactions"),
        where("complaintId", "==", complaintId),
        orderBy("txnAt", "asc"),
        limit(100)
      )
    ),
    getDocs(
      query(
        collection(db, "withdrawals"),
        where("linkedComplaintId", "==", complaintId),
        orderBy("withdrawnAt", "asc"),
        limit(100)
      )
    ),
    getDocs(
      query(
        collection(db, "riskScores"),
        where("complaintId", "==", complaintId),
        limit(1)
      )
    ),
    getDoc(doc(db, "alerts", `alert_${complaintId}`)),
    importId && importId !== "manual"
      ? getDoc(doc(db, "imports", importId))
      : Promise.resolve(null),
  ]);

  return {
    complaint,
    transactions: txnsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    withdrawals: wdSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
    latestScore: scoreSnap.docs[0]
      ? { id: scoreSnap.docs[0].id, ...scoreSnap.docs[0].data() }
      : null,
    alert: alertSnap.exists() ? { id: alertSnap.id, ...alertSnap.data() } : null,
    importProvenance:
      impSnap && impSnap.exists()
        ? { id: impSnap.id, ...impSnap.data() }
        : null,
  };
}

export async function rescoreCase(complaintId: string): Promise<RescoreResult> {
  const baseUrl = (
    import.meta.env.VITE_SCORING_API_URL || "http://localhost:8000"
  ).replace(/\/$/, "");
  try {
    const token = await getIdToken();
    const res = await fetch(`${baseUrl}/scoring/case/${complaintId}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: data.detail || `Failed (${res.status})` };
    }
    return {
      ok: true,
      score: data.score,
      band: data.band,
      reasons: data.reasons || [],
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Scoring service unreachable",
    };
  }
}
