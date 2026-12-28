import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  Timestamp,
  where,
} from "firebase/firestore";
import { db } from "../lib/firebase";

export interface HeatmapHotspot {
  key: string;
  hotspotCity: string;
  latitude: number;
  longitude: number;
  complaintCount: number;
  maxScore: number;
  avgScore: number;
  band: string;
  complaintIds: string[];
}

export interface HeatmapAtm {
  id: string;
  bank: string;
  city: string;
  latitude: number;
  longitude: number;
}

export interface HeatmapFilter {
  days: number;
  city: string;
  minScore: number;
}

export interface HeatmapData {
  hotspots: HeatmapHotspot[];
  atms: HeatmapAtm[];
}

function bandFromScore(score: number): string {
  if (score >= 85) return "critical";
  if (score >= 70) return "high";
  if (score >= 40) return "medium";
  return "low";
}

export async function fetchHeatmapData(
  filter: HeatmapFilter
): Promise<HeatmapData> {
  const since = Timestamp.fromDate(
    new Date(Date.now() - filter.days * 24 * 60 * 60 * 1000)
  );

  const [scoresSnap, atmsSnap] = await Promise.all([
    getDocs(
      query(
        collection(db, "riskScores"),
        where("computedAt", ">=", since),
        orderBy("computedAt", "desc"),
        limit(300)
      )
    ),
    getDocs(query(collection(db, "atmLocations"), limit(300))),
  ]);

  const cityFilter = filter.city.trim().toLowerCase();
  const groups = new Map<
    string,
    {
      city: string;
      lat: number;
      lng: number;
      scores: number[];
      complaintIds: string[];
    }
  >();

  scoresSnap.forEach((docSnap) => {
    const d = docSnap.data();
    const score = Number(d.score || 0);
    const lat = Number(d.latitude || 0);
    const lng = Number(d.longitude || 0);
    const city = String(d.hotspotCity || "");
    if (score < filter.minScore) return;
    if (lat === 0 && lng === 0) return;
    if (cityFilter && !city.toLowerCase().includes(cityFilter)) return;

    const key = `${city.toLowerCase()}_${lat.toFixed(2)}_${lng.toFixed(2)}`;
    const cur = groups.get(key);
    if (cur) {
      cur.scores.push(score);
      cur.complaintIds.push(String(d.complaintId || ""));
    } else {
      groups.set(key, {
        city,
        lat,
        lng,
        scores: [score],
        complaintIds: [String(d.complaintId || "")],
      });
    }
  });

  const hotspots: HeatmapHotspot[] = Array.from(groups.entries()).map(
    ([key, g]) => {
      const maxScore = Math.max(...g.scores);
      const avgScore = Math.round(
        g.scores.reduce((a, b) => a + b, 0) / g.scores.length
      );
      return {
        key,
        hotspotCity: g.city,
        latitude: g.lat,
        longitude: g.lng,
        complaintCount: g.scores.length,
        maxScore,
        avgScore,
        band: bandFromScore(maxScore),
        complaintIds: Array.from(new Set(g.complaintIds.filter(Boolean))),
      };
    }
  );

  const atms: HeatmapAtm[] = [];
  atmsSnap.forEach((docSnap) => {
    const d = docSnap.data();
    const lat = Number(d.latitude || 0);
    const lng = Number(d.longitude || 0);
    const city = String(d.city || "");
    if (lat === 0 && lng === 0) return;
    if (cityFilter && !city.toLowerCase().includes(cityFilter)) return;
    atms.push({
      id: docSnap.id,
      bank: String(d.bank || ""),
      city,
      latitude: lat,
      longitude: lng,
    });
  });

  return { hotspots, atms };
}
