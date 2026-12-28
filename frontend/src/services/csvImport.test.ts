import { describe, expect, it, vi } from "vitest";
import {
  mapEntityToFirestoreDoc,
  parseComplaintsCsv,
  parseEntityCsv,
  validateReferentialIntegrity,
} from "./csvImport";

vi.mock("firebase/firestore", async () => {
  const actual = await vi.importActual<typeof import("firebase/firestore")>(
    "firebase/firestore"
  );
  return {
    ...actual,
    getDocs: vi.fn(async () => ({
      forEach: () => {},
    })),
  };
});

describe("parseComplaintsCsv", () => {
  it("parses valid complaint rows", () => {
    const csv = [
      "complaintId,reportedAt,crimeType,amount,victimCity,victimState,status",
      "CMP-1001,2026-12-01T10:00:00Z,UPI Fraud,25000,Pune,Maharashtra,open",
    ].join("\n");

    const res = parseComplaintsCsv(csv);
    expect(res.headerError).toBeUndefined();
    expect(res.valid).toHaveLength(1);
    expect(res.failed).toHaveLength(0);
    expect(res.valid[0].amount).toBe(25000);
  });

  it("rejects wrong or missing headers", () => {
    const csv = ["id,date,amount", "1,2026-12-01T10:00:00Z,100"].join("\n");
    const res = parseComplaintsCsv(csv);
    expect(res.headerError).toContain("Missing required header(s)");
    expect(res.valid).toHaveLength(0);
  });

  it("reports bad rows with row number and reason", () => {
    const csv = [
      "complaintId,reportedAt,crimeType,amount,victimCity,victimState,status",
      "CMP-1002,bad-date,UPI Fraud,-50,Pune,Maharashtra,open",
    ].join("\n");
    const res = parseComplaintsCsv(csv);
    expect(res.valid).toHaveLength(0);
    expect(res.failed).toHaveLength(1);
    expect(res.failed[0].row).toBe(2);
    expect(res.failed[0].reason).toContain("YYYY-MM-DDTHH:MM:SSZ");
  });

  it("flags duplicate complaintId within the same file", () => {
    const csv = [
      "complaintId,reportedAt,crimeType,amount,victimCity,victimState,status",
      "CMP-1003,2026-12-01T10:00:00Z,UPI Fraud,1000,Pune,Maharashtra,open",
      "CMP-1003,2026-12-01T11:00:00Z,UPI Fraud,2000,Pune,Maharashtra,open",
    ].join("\n");
    const res = parseComplaintsCsv(csv);
    expect(res.valid).toHaveLength(1);
    expect(res.failed).toHaveLength(1);
    expect(res.failed[0].row).toBe(3);
    expect(res.failed[0].reason).toContain("Duplicate complaintId");
  });
});

describe("Prompt 5 multi-entity validation, masking, and referential checks", () => {
  it("rejects bad coordinates on atmLocations", () => {
    const csv = [
      "atmId,bank,city,state,latitude,longitude",
      "ATM-1,SBI,Pune,Maharashtra,95.5,73.8",
    ].join("\n");
    const res = parseEntityCsv("atmLocations", csv);
    expect(res.valid).toHaveLength(0);
    expect(res.failed).toHaveLength(1);
    expect(res.failed[0].reason).toContain("latitude");
  });

  it("masks account numbers before Firestore write and flags maskingApplied", () => {
    const csv = [
      "txnId,complaintId,fromAccount,toAccount,amount,channel,txnAt,city",
      "TXN-1,,123456789012,987654324821,5000,IMPS,2026-12-01T10:00:00Z,Pune",
    ].join("\n");
    const res = parseEntityCsv("transactions", csv);
    expect(res.valid).toHaveLength(1);
    expect(res.maskingApplied).toBe(true);

    const mapped = mapEntityToFirestoreDoc("transactions", res.valid[0], "imp-1");
    expect(mapped.data.fromAccountMasked).toBe("****9012");
    expect(mapped.data.toAccountMasked).toBe("****4821");
    expect(mapped.data.fromAccount).toBeUndefined();
    expect(mapped.data.toAccount).toBeUndefined();
  });

  it("rejects unknown complaintId on transactions", async () => {
    const csv = [
      "txnId,complaintId,fromAccount,toAccount,amount,channel,txnAt,city",
      "TXN-2,CMP-MISSING,123456789012,987654324821,5000,IMPS,2026-12-01T10:00:00Z,Pune",
    ].join("\n");
    const parsed = parseEntityCsv("transactions", csv);
    const checked = await validateReferentialIntegrity("transactions", parsed);
    expect(checked.valid).toHaveLength(0);
    expect(checked.failed).toHaveLength(1);
    expect(checked.failed[0].reason).toContain("Unknown complaintId: CMP-MISSING");
  });

  it("rejects unknown atmId on withdrawals", async () => {
    const csv = [
      "withdrawalId,atmId,account,amount,withdrawnAt,linkedComplaintId",
      "WD-1,ATM-MISSING,987654324821,5000,2026-12-01T10:00:00Z,",
    ].join("\n");
    const parsed = parseEntityCsv("withdrawals", csv);
    const checked = await validateReferentialIntegrity("withdrawals", parsed);
    expect(checked.valid).toHaveLength(0);
    expect(checked.failed).toHaveLength(1);
    expect(checked.failed[0].reason).toContain("Unknown atmId: ATM-MISSING");
  });
});
