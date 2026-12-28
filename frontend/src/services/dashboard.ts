import {
  collection,
  getAggregateFromServer,
  getCountFromServer,
  getDocs,
  limit,
  orderBy,
  query,
  sum,
  Timestamp,
  where,
} from "firebase/firestore";
import { db } from "../lib/firebase";

export interface DashboardKpis {
  totalComplaints: number;
  amountAtRisk: number;
  openAlertsByBand: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
  criticalAlerts: number;
  importsThisWeek: number;
  lastScoringRunAt: Timestamp | null;
}

export interface DashboardCharts {
  complaintsByCrimeType: { name: string; count: number }[];
  complaintsByDay: { day: string; count: number }[];
  alertsByStatus: { status: string; count: number }[];
  topHotspotCities: { city: string; maxScore: number; count: number }[];
}

export interface DashboardData {
  kpis: DashboardKpis;
  charts: DashboardCharts;
}

export async function fetchDashboardData(days = 30): Promise<DashboardData> {
  const now = new Date();
  const sinceDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const sinceTs = Timestamp.fromDate(sinceDate);
  const weekAgoTs = Timestamp.fromDate(
    new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
  );

  const complaintsRef = collection(db, "complaints");
  const alertsRef = collection(db, "alerts");
  const importsRef = collection(db, "imports");

  const [
    totalSnap,
    riskSumSnap,
    critSnap,
    highSnap,
    medSnap,
    lowSnap,
    importsSnap,
    lastRunSnap,
    openStatusSnap,
    ackStatusSnap,
    resStatusSnap,
    boundedComplaintsSnap,
    boundedAlertsSnap,
  ] = await Promise.all([
    getCountFromServer(query(complaintsRef, where("reportedAt", ">=", sinceTs))),
    getAggregateFromServer(
      query(
        complaintsRef,
        where("status", "==", "open"),
        where("reportedAt", ">=", sinceTs)
      ),
      { total: sum("amount") }
    ),
    getCountFromServer(
      query(alertsRef, where("status", "==", "open"), where("band", "==", "critical"))
    ),
    getCountFromServer(
      query(alertsRef, where("status", "==", "open"), where("band", "==", "high"))
    ),
    getCountFromServer(
      query(alertsRef, where("status", "==", "open"), where("band", "==", "medium"))
    ),
    getCountFromServer(
      query(alertsRef, where("status", "==", "open"), where("band", "==", "low"))
    ),
    getCountFromServer(query(importsRef, where("createdAt", ">=", weekAgoTs))),
    getDocs(
      query(collection(db, "riskScores"), orderBy("computedAt", "desc"), limit(1))
    ),
    getCountFromServer(query(alertsRef, where("status", "==", "open"))),
    getCountFromServer(query(alertsRef, where("status", "==", "acknowledged"))),
    getCountFromServer(query(alertsRef, where("status", "==", "resolved"))),
    getDocs(
      query(
        complaintsRef,
        where("reportedAt", ">=", sinceTs),
        orderBy("reportedAt", "asc"),
        limit(500)
      )
    ),
    getDocs(
      query(
        alertsRef,
        where("status", "==", "open"),
        orderBy("riskScore", "desc"),
        limit(100)
      )
    ),
  ]);

  const byCrimeType = new Map<string, number>();
  const byDay = new Map<string, number>();
  boundedComplaintsSnap.forEach((docSnap) => {
    const d = docSnap.data();
    const ct = String(d.crimeType || "Unknown");
    byCrimeType.set(ct, (byCrimeType.get(ct) || 0) + 1);

    const ts = d.reportedAt as Timestamp | undefined;
    if (ts && typeof ts.toDate === "function") {
      const day = ts.toDate().toISOString().slice(0, 10);
      byDay.set(day, (byDay.get(day) || 0) + 1);
    }
  });

  const byCity = new Map<string, { maxScore: number; count: number }>();
  boundedAlertsSnap.forEach((docSnap) => {
    const d = docSnap.data();
    const city = String(d.hotspotCity || "Unknown");
    const score = Number(d.riskScore || 0);
    const cur = byCity.get(city);
    if (cur) {
      cur.count += 1;
      cur.maxScore = Math.max(cur.maxScore, score);
    } else {
      byCity.set(city, { maxScore: score, count: 1 });
    }
  });

  const lastRunDoc = lastRunSnap.docs[0]?.data();

  return {
    kpis: {
      totalComplaints: totalSnap.data().count,
      amountAtRisk: Number(riskSumSnap.data().total || 0),
      openAlertsByBand: {
        critical: critSnap.data().count,
        high: highSnap.data().count,
        medium: medSnap.data().count,
        low: lowSnap.data().count,
      },
      criticalAlerts: critSnap.data().count,
      importsThisWeek: importsSnap.data().count,
      lastScoringRunAt: (lastRunDoc?.computedAt as Timestamp) || null,
    },
    charts: {
      complaintsByCrimeType: Array.from(byCrimeType.entries()).map(
        ([name, count]) => ({ name, count })
      ),
      complaintsByDay: Array.from(byDay.entries()).map(([day, count]) => ({
        day,
        count,
      })),
      alertsByStatus: [
        { status: "open", count: openStatusSnap.data().count },
        { status: "acknowledged", count: ackStatusSnap.data().count },
        { status: "resolved", count: resStatusSnap.data().count },
      ],
      topHotspotCities: Array.from(byCity.entries())
        .map(([city, v]) => ({ city, ...v }))
        .sort((a, b) => b.maxScore - a.maxScore)
        .slice(0, 10),
    },
  };
}
