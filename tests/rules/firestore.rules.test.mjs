import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";
import { afterAll, beforeAll, describe, it } from "vitest";

let testEnv;

beforeAll(async () => {
  const rules = readFileSync(resolve(process.cwd(), "../firestore.rules"), "utf8");
  testEnv = await initializeTestEnvironment({
    projectId: "cashout-sentinel-rbac-test",
    firestore: {
      rules,
      host: "127.0.0.1",
      port: 8080,
    },
  });
});

afterAll(async () => {
  await testEnv?.cleanup();
});

describe("Firestore RBAC rules (Prompt 3)", () => {
  it("denies unauthenticated read on complaints and alerts", async () => {
    const db = testEnv.unauthenticatedContext().firestore();
    await assertFails(getDoc(doc(db, "complaints", "c1")));
    await assertFails(getDoc(doc(db, "alerts", "a1")));
  });

  it("denies auditor write on complaints", async () => {
    const db = testEnv
      .authenticatedContext("auditor-1", { role: "auditor" })
      .firestore();
    await assertFails(
      setDoc(doc(db, "complaints", "c1"), { amount: 1000, status: "open" })
    );
  });

  it("allows investigator write on complaints, transactions, atmLocations, withdrawals", async () => {
    const db = testEnv
      .authenticatedContext("inv-1", { role: "investigator" })
      .firestore();
    await assertSucceeds(
      setDoc(doc(db, "complaints", "c1"), { amount: 1000, status: "open" })
    );
    await assertSucceeds(
      setDoc(doc(db, "transactions", "t1"), { amount: 500 })
    );
    await assertSucceeds(
      setDoc(doc(db, "atmLocations", "atm1"), { city: "Pune" })
    );
    await assertSucceeds(
      setDoc(doc(db, "withdrawals", "w1"), { amount: 500 })
    );
  });

  it("denies non-admin settings write, allows admin settings write", async () => {
    const invDb = testEnv
      .authenticatedContext("inv-1", { role: "investigator" })
      .firestore();
    await assertFails(
      setDoc(doc(invDb, "settings", "global"), { highThreshold: 75 })
    );

    const adminDb = testEnv
      .authenticatedContext("admin-1", { role: "admin" })
      .firestore();
    await assertSucceeds(
      setDoc(doc(adminDb, "settings", "global"), { highThreshold: 75 })
    );
  });

  it("denies client riskScores write even for admin", async () => {
    const adminDb = testEnv
      .authenticatedContext("admin-1", { role: "admin" })
      .firestore();
    await assertFails(
      setDoc(doc(adminDb, "riskScores", "r1_c1"), { score: 88 })
    );
  });

  it("allows auditLogs create with actorUid == uid, denies update/delete even for admin", async () => {
    const adminDb = testEnv
      .authenticatedContext("admin-1", { role: "admin" })
      .firestore();
    const logRef = doc(adminDb, "auditLogs", `log-${Date.now()}`);
    await assertSucceeds(
      setDoc(logRef, {
        actorUid: "admin-1",
        action: "test",
      })
    );
    await assertFails(
      updateDoc(logRef, { action: "tampered" })
    );
    await assertFails(deleteDoc(logRef));
  });

  it("enforces alert state machine per role (Prompt 11)", async () => {
    await testEnv.withSecurityRulesDisabled(async (ctx) => {
      await setDoc(doc(ctx.firestore(), "alerts", "alert_test"), {
        status: "open",
        riskScore: 80,
      });
    });

    const audDb = testEnv
      .authenticatedContext("aud-1", { role: "auditor" })
      .firestore();
    await assertFails(
      updateDoc(doc(audDb, "alerts", "alert_test"), { status: "acknowledged" })
    );

    const bankDb = testEnv
      .authenticatedContext("bank-1", { role: "bankOfficer" })
      .firestore();
    await assertSucceeds(
      updateDoc(doc(bankDb, "alerts", "alert_test"), { status: "acknowledged" })
    );
    await assertFails(
      updateDoc(doc(bankDb, "alerts", "alert_test"), { status: "escalated" })
    );

    const invDb = testEnv
      .authenticatedContext("inv-1", { role: "investigator" })
      .firestore();
    await assertSucceeds(
      updateDoc(doc(invDb, "alerts", "alert_test"), { status: "resolved" })
    );
    // Final state: cannot transition out of resolved
    await assertFails(
      updateDoc(doc(invDb, "alerts", "alert_test"), { status: "acknowledged" })
    );
  });
});
