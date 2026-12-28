#!/usr/bin/env node
/**
 * Trusted Admin SDK script to assign a custom-claim `role` to a Firebase Auth user.
 *
 * Usage:
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\service-account.json"
 *   node scripts/set-admin-claim.mjs <uid-or-email> [admin|investigator|bankOfficer|auditor]
 *
 * For local Auth Emulator:
 *   $env:FIREBASE_AUTH_EMULATOR_HOST="localhost:9099"
 *   $env:FIREBASE_PROJECT_ID="cashout-sentinel"
 *   node scripts/set-admin-claim.mjs <uid-or-email> admin
 */
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const ALLOWED_ROLES = new Set(["admin", "investigator", "bankOfficer", "auditor"]);

const target = process.argv[2];
const role = process.argv[3] || "admin";

if (!target || !ALLOWED_ROLES.has(role)) {
  console.error(
    "Usage: node scripts/set-admin-claim.mjs <uid-or-email> [admin|investigator|bankOfficer|auditor]"
  );
  process.exit(1);
}

const projectId =
  process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT;

if (process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  initializeApp({ projectId: projectId || "cashout-sentinel" });
} else {
  initializeApp({ credential: applicationDefault(), projectId });
}

const auth = getAuth();
const user = target.includes("@")
  ? await auth.getUserByEmail(target)
  : await auth.getUser(target);

await auth.setCustomUserClaims(user.uid, { role });
console.log(`Set custom claim role="${role}" for uid=${user.uid} (${user.email})`);
