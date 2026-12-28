import { describe, expect, it } from "vitest";
import { Timestamp } from "firebase/firestore";
import { ALLOWED_TRANSITIONS, isOverdue } from "./alerts";

describe("alerts state machine & SLA", () => {
  it("enforces legal transitions and blocks transitions from resolved", () => {
    expect(ALLOWED_TRANSITIONS.open).toEqual(["acknowledged"]);
    expect(ALLOWED_TRANSITIONS.acknowledged).toContain("assigned");
    expect(ALLOWED_TRANSITIONS.acknowledged).toContain("escalated");
    expect(ALLOWED_TRANSITIONS.acknowledged).toContain("resolved");
    expect(ALLOWED_TRANSITIONS.resolved).toEqual([]);
  });

  it("flags overdue non-resolved alerts", () => {
    const past = Timestamp.fromDate(new Date(Date.now() - 60_000));
    const future = Timestamp.fromDate(new Date(Date.now() + 60_000));
    expect(isOverdue(past, "open")).toBe(true);
    expect(isOverdue(past, "resolved")).toBe(false);
    expect(isOverdue(future, "open")).toBe(false);
  });
});
