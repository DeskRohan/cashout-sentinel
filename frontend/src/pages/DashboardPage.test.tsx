import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { DashboardPage } from "./DashboardPage";

vi.mock("../services/dashboard", () => ({
  fetchDashboardData: vi.fn(async () => ({
    kpis: {
      totalComplaints: 0,
      amountAtRisk: 0,
      openAlertsByBand: { critical: 0, high: 0, medium: 0, low: 0 },
      criticalAlerts: 0,
      importsThisWeek: 0,
      lastScoringRunAt: null,
    },
    charts: {
      complaintsByCrimeType: [],
      complaintsByDay: [],
      alertsByStatus: [
        { status: "open", count: 0 },
        { status: "acknowledged", count: 0 },
        { status: "resolved", count: 0 },
      ],
      topHotspotCities: [],
    },
  })),
}));

describe("DashboardPage", () => {
  it("renders analytics dashboard shell and date range filter", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    );
    expect(html).toContain("Analytics Dashboard");
    expect(html).toContain("Last 30 days");
  });
});
