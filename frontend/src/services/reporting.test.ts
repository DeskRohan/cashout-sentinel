import { describe, expect, it } from "vitest";
import { computeEvidenceHash, toCsvString } from "./reporting";

describe("reporting service", () => {
  it("generates headers-only CSV when 0 rows match", () => {
    const csv = toCsvString("complaints", []);
    expect(csv).toBe("id,crimeType,amount,victimCity,victimState,status\n");
  });

  it("escapes CSV formula-injection cells starting with = + - @", () => {
    const csv = toCsvString("complaints", [
      { id: "1", crimeType: "=cmd|'/C calc'!A0", amount: 100, victimCity: "+Pune", victimState: "-MH", status: "@open" },
    ]);
    expect(csv).toContain("'=cmd");
    expect(csv).toContain("'+Pune");
    expect(csv).toContain("'-MH");
    expect(csv).toContain("'@open");
  });

  it("changes SHA-256 evidence hash when a document changes", async () => {
    const h1 = await computeEvidenceHash({ id: "CMP-1", amount: 1000 });
    const h2 = await computeEvidenceHash({ id: "CMP-1", amount: 2000 });
    expect(h1).not.toBe(h2);
    expect(h1).toHaveLength(64);
  });
});
