import { describe, expect, it, vi } from "vitest";
import { createManualRecord, queryRecordsPage } from "./records";

const mockGetDocs = vi.fn();

vi.mock("firebase/firestore", async () => {
  const actual = await vi.importActual<typeof import("firebase/firestore")>(
    "firebase/firestore"
  );
  return {
    ...actual,
    getDocs: (...args: unknown[]) => mockGetDocs(...args),
  };
});

describe("records service", () => {
  it("returns empty state when no documents exist", async () => {
    mockGetDocs.mockResolvedValueOnce({ docs: [] });
    const res = await queryRecordsPage({ entity: "complaints", pageSize: 20 });
    expect(res.items).toEqual([]);
    expect(res.lastDoc).toBeNull();
    expect(res.hasMore).toBe(false);
  });

  it("handles cursor pagination when more than pageSize docs exist", async () => {
    const fakeDocs = [
      { id: "c1", data: () => ({ amount: 100 }) },
      { id: "c2", data: () => ({ amount: 200 }) },
      { id: "c3", data: () => ({ amount: 300 }) },
    ];
    mockGetDocs.mockResolvedValueOnce({ docs: fakeDocs });
    const res = await queryRecordsPage({ entity: "complaints", pageSize: 2 });
    expect(res.items).toHaveLength(2);
    expect(res.hasMore).toBe(true);
    expect(res.lastDoc?.id).toBe("c2");
  });

  it("returns field-level validation errors on invalid manual record", async () => {
    const res = await createManualRecord("complaints", {
      complaintId: "",
      reportedAt: "bad-date",
      crimeType: "UPI Fraud",
      amount: "-10",
      victimCity: "Pune",
      victimState: "Maharashtra",
      status: "open",
    });
    expect(res.ok).toBe(false);
    expect(res.fieldErrors?.complaintId).toBeDefined();
    expect(res.fieldErrors?.reportedAt).toBeDefined();
    expect(res.fieldErrors?.amount).toBeDefined();
  });
});
