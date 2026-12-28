import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { CaseDetailPage } from "./CaseDetailPage";

vi.mock("../services/caseDetail", () => ({
  fetchCaseDetail: vi.fn(async () => ({
    complaint: null,
    transactions: [],
    withdrawals: [],
    latestScore: null,
    alert: null,
    importProvenance: null,
  })),
  rescoreCase: vi.fn(),
}));

describe("CaseDetailPage", () => {
  it("renders loading state initially", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/cases/CMP-1"]}>
        <Routes>
          <Route path="/cases/:complaintId" element={<CaseDetailPage />} />
        </Routes>
      </MemoryRouter>
    );
    expect(html).toContain("Loading case CMP-1");
  });
});
