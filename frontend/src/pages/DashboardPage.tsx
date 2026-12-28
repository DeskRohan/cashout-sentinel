import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { LottieState } from "../components/LottieState";
import { KpiSkeletonRow, TableSkeleton } from "../components/Skeleton";
import { fetchDashboardData, type DashboardData } from "../services/dashboard";
import { formatINR, formatIST } from "../utils/format";

export function DashboardPage() {
  const [days, setDays] = useState(30);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    fetchDashboardData(days)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active)
          setError(
            err instanceof Error ? err.message : "Failed to load dashboard"
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [days]);

  const isEmpty = data && data.kpis.totalComplaints === 0;

  return (
    <main className="max-w-7xl mx-auto p-6 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#1A1F1C]">
            Analytics Dashboard
          </h1>
          <p className="text-xs text-[#5A645E]">
            Live Firestore aggregations and bounded time-window charts.
          </p>
        </div>
        <select
          aria-label="Date range"
          value={days}
          onChange={(e) => setDays(Number(e.target.value))}
          className="rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-1.5 text-xs text-[#1A1F1C]"
        >
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </header>

      {error && (
        <div className="rounded-[6px] border border-[#B3261E]/30 bg-[#B3261E]/10 p-3 text-xs text-[#B3261E]">
          {error}
        </div>
      )}

      {loading ? (
        <KpiSkeletonRow />
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiCard
            label="Total Complaints"
            value={String(data?.kpis.totalComplaints ?? 0)}
          />
          <KpiCard
            label="Amount at Risk (Open)"
            value={formatINR(data?.kpis.amountAtRisk ?? 0)}
          />
          <KpiCard
            label="Critical Alerts"
            value={String(data?.kpis.criticalAlerts ?? 0)}
          />
          <KpiCard
            label="Last Scoring Run"
            value={formatIST(data?.kpis.lastScoringRunAt)}
          />
        </section>
      )}

      {isEmpty && !loading && (
        <div className="rounded-[6px] border border-[#E3E0D5] bg-white topo-bg p-8 text-center space-y-3">
          <LottieState type="shield" size={64} />
          <p className="text-sm font-medium text-[#1A1F1C]">
            No data yet - import complaints to see analytics
          </p>
          <Link
            to="/data"
            className="inline-block rounded-[6px] bg-[#1F3D2B] hover:bg-[#173021] px-4 py-2 text-xs font-medium text-white transition-colors duration-150"
          >
            Go to Data Import
          </Link>
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={4} />
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard
            title="Complaints by Crime Type"
            empty={!data || data.charts.complaintsByCrimeType.length === 0}
          >
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data?.charts.complaintsByCrimeType || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E0D5" />
                <XAxis dataKey="name" stroke="#5A645E" fontSize={11} />
                <YAxis stroke="#5A645E" fontSize={11} />
                <Tooltip />
                <Bar dataKey="count" fill="#1F3D2B" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title={`Complaints by Day (Last ${days}d)`}
            empty={!data || data.charts.complaintsByDay.length === 0}
          >
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={data?.charts.complaintsByDay || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E0D5" />
                <XAxis dataKey="day" stroke="#5A645E" fontSize={11} />
                <YAxis stroke="#5A645E" fontSize={11} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#1F3D2B" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Alerts by Status"
            empty={
              !data || data.charts.alertsByStatus.every((s) => s.count === 0)
            }
          >
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data?.charts.alertsByStatus || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E0D5" />
                <XAxis dataKey="status" stroke="#5A645E" fontSize={11} />
                <YAxis stroke="#5A645E" fontSize={11} />
                <Tooltip />
                <Bar dataKey="count" fill="#B08D3C" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Top Hotspot Cities (Max Risk Score)"
            empty={!data || data.charts.topHotspotCities.length === 0}
          >
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data?.charts.topHotspotCities || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E3E0D5" />
                <XAxis dataKey="city" stroke="#5A645E" fontSize={11} />
                <YAxis stroke="#5A645E" fontSize={11} domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="maxScore" fill="#C2540A" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </section>
      )}
    </main>
  );
}

function KpiCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[6px] border border-[#E3E0D5] bg-white p-4">
      <p className="text-xs text-[#5A645E]">{label}</p>
      <p className="text-lg font-bold text-[#1A1F1C] mt-1 tabular-nums">
        {value}
      </p>
    </div>
  );
}

function ChartCard({
  title,
  empty,
  children,
}: {
  title: string;
  empty: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-[6px] border border-[#E3E0D5] bg-white p-4 space-y-3">
      <h2 className="text-sm font-semibold text-[#1A1F1C]">{title}</h2>
      {empty ? (
        <div className="h-[220px] flex items-center justify-center text-xs text-[#5A645E]">
          No data in selected range.
        </div>
      ) : (
        children
      )}
    </div>
  );
}
