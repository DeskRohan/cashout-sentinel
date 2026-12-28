// Usage (trusted machine only, never in the browser):
//   GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json \
//   node scripts/set-admin-claim.mjs user@example.com admin
// Roles: admin | investigator | bankOfficer | auditor
// Requires: npm install firebase-admin (in scripts/ or project root)
import admin from "firebase-admin";

const [email, role] = process.argv.slice(2);
const ROLES = ["admin", "investigator", "bankOfficer", "auditor"];
if (!email || !ROLES.includes(role)) {
  console.error("Usage: node scripts/set-admin-claim.mjs <email> <admin|investigator|bankOfficer|auditor>");
  process.exit(1);
}
if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error("Set GOOGLE_APPLICATION_CREDENTIALS to your service-account JSON path (keep it out of git).");
  process.exit(1);
}
admin.initializeApp({ credential: admin.credential.applicationDefault() });
const user = await admin.auth().getUserByEmail(email);
await admin.auth().setCustomUserClaims(user.uid, { role });
console.log(`Role '${role}' set for ${email} (${user.uid}). User must sign out and sign in again.`);
