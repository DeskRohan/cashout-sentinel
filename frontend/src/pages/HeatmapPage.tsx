import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { LottieState } from "../components/LottieState";
import { RiskBadge } from "../components/RiskBadge";
import { MapSkeleton } from "../components/Skeleton";
import {
  fetchHeatmapData,
  type HeatmapData,
  type HeatmapHotspot,
} from "../services/heatmap";

const BAND_COLORS: Record<string, string> = {
  critical: "#B3261E",
  high: "#C2540A",
  medium: "#B7791F",
  low: "#2E7D4F",
};

export function HeatmapPage() {
  const [days, setDays] = useState(30);
  const [city, setCity] = useState("");
  const [minScore, setMinScore] = useState(0);
  const [data, setData] = useState<HeatmapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<HeatmapHotspot | null>(null);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchHeatmapData({ days, city, minScore })
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active)
          setError(
            err instanceof Error ? err.message : "Failed to load heatmap"
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [days, city, minScore]);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;
    const map = L.map(mapContainerRef.current).setView([20.5937, 78.9629], 5);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);
    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layer;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer || !data) return;

    layer.clearLayers();
    const bounds: L.LatLngExpression[] = [];

    for (const atm of data.atms) {
      const pos: L.LatLngExpression = [atm.latitude, atm.longitude];
      bounds.push(pos);
      L.circleMarker(pos, {
        radius: 4,
        color: "#1F3D2B",
        fillColor: "#1F3D2B",
        fillOpacity: 0.9,
      })
        .bindTooltip(`ATM ${atm.id} (${atm.bank}, ${atm.city})`)
        .addTo(layer);
    }

    for (const h of data.hotspots) {
      const pos: L.LatLngExpression = [h.latitude, h.longitude];
      bounds.push(pos);
      const color = BAND_COLORS[h.band] || "#2E7D4F";
      const marker = L.circleMarker(pos, {
        radius: Math.min(28, 8 + h.complaintCount * 4),
        color,
        fillColor: color,
        fillOpacity: 0.4,
      });
      marker.on("click", () => setSelected(h));
      marker
        .bindTooltip(
          `${h.hotspotCity}: max ${h.maxScore} (${h.complaintCount} complaint(s))`
        )
        .addTo(layer);
    }

    if (bounds.length > 0) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [30, 30], maxZoom: 12 });
    } else {
      map.setView([20.5937, 78.9629], 5);
    }
  }, [data]);

  const noCoords =
    data && data.hotspots.length === 0 && data.atms.length === 0;

  return (
    <main className="max-w-7xl mx-auto p-6 space-y-5">
      <header>
        <h1 className="text-xl font-bold text-[#1A1F1C]">GIS Risk Heatmap</h1>
        <p className="text-xs text-[#5A645E]">
          Hotspots from latest riskScores and ATM locations (OpenStreetMap).
        </p>
      </header>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <select
          aria-label="Time range"
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-1.5 text-xs text-[#1A1F1C]"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>

        <input
          type="text"
          placeholder="Filter by city..."
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-1.5 text-xs text-[#1A1F1C]"
        />

        <select
          aria-label="Minimum score"
          value={minScore}
          onChange={(e) => setMinScore(Number(e.target.value))}
          className="rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-1.5 text-xs text-[#1A1F1C]"
        >
          <option value={0}>Min Score: 0 (All)</option>
          <option value={40}>Min Score: 40 (Medium+)</option>
          <option value={70}>Min Score: 70 (High+)</option>
          <option value={85}>Min Score: 85 (Critical)</option>
        </select>
      </section>

      {error && (
        <div className="rounded-[6px] border border-[#B3261E]/30 bg-[#B3261E]/10 p-3 text-xs text-[#B3261E]">
          {error}
        </div>
      )}

      {noCoords && !loading && (
        <div className="rounded-[6px] border border-[#E3E0D5] bg-white topo-bg p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <LottieState type="radar" size={44} />
            <p className="text-xs text-[#1A1F1C]">
              No ATM or hotspot coordinates in Firestore yet. Import{" "}
              <code>atmLocations</code> and <code>complaints</code>, then run
              scoring.
            </p>
          </div>
          <Link
            to="/data"
            className="rounded-[6px] bg-[#1F3D2B] hover:bg-[#173021] px-3 py-1.5 text-xs font-medium text-white"
          >
            Go to Data Import
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          {loading && !mapRef.current && <MapSkeleton />}
          <div
            ref={mapContainerRef}
            className="h-[440px] rounded-[6px] border border-[#E3E0D5] overflow-hidden z-0 bg-white"
          />
        </div>

        <aside className="rounded-[6px] border border-[#E3E0D5] bg-white p-4 space-y-3">
          <h2 className="text-sm font-semibold text-[#1A1F1C]">
            Hotspot Drill-Down
          </h2>
          {!selected ? (
            <p className="text-xs text-[#5A645E]">
              Click a hotspot circle on the map to inspect its score stats and
              linked complaints.
            </p>
          ) : (
            <div className="space-y-2.5 text-xs">
              <p className="text-base font-bold text-[#1A1F1C]">
                {selected.hotspotCity}
              </p>
              <RiskBadge band={selected.band} score={selected.maxScore} />
              <p className="text-[#5A645E] tabular-nums">
                Avg Score: {selected.avgScore} · Complaints:{" "}
                {selected.complaintCount}
              </p>
              <div className="pt-2 border-t border-[#E3E0D5] space-y-1">
                <p className="text-[#5A645E]">Linked Complaints:</p>
                {selected.complaintIds.map((cid) => (
                  <div key={cid}>
                    <Link
                      to={`/cases/${cid}`}
                      className="font-mono text-[#1F3D2B] hover:underline"
                    >
                      {cid}
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </main>
  );
}
