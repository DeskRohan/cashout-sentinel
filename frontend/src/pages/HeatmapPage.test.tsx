import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { HeatmapPage } from "./HeatmapPage";

vi.mock("leaflet", () => ({ default: {} }));
vi.mock("../services/heatmap", () => ({
  fetchHeatmapData: vi.fn(async () => ({
    hotspots: [],
    atms: [],
  })),
}));

describe("HeatmapPage", () => {
  it("renders GIS Risk Heatmap shell and filters", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <HeatmapPage />
      </MemoryRouter>
    );
    expect(html).toContain("GIS Risk Heatmap");
    expect(html).toContain("Min Score: 0 (All)");
  });
});
