import {
  GoogleAuthProvider,
  onIdTokenChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { auth } from "../lib/firebase";
import { appendAuditLog } from "./audit";

export type UserRole = "admin" | "investigator" | "bankOfficer" | "auditor" | "";

export function isGoogleSignInEnabled(): boolean {
  return import.meta.env.VITE_ENABLE_GOOGLE_SIGNIN === "true";
}

export async function getUserRole(user: User | null): Promise<UserRole> {
  if (!user) return "";
  const tokenResult = await user.getIdTokenResult();
  const claim = tokenResult.claims.role;
  if (
    claim === "admin" ||
    claim === "investigator" ||
    claim === "bankOfficer" ||
    claim === "auditor"
  ) {
    return claim;
  }
  return "";
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  await appendAuditLog("auth.login", "users", cred.user.uid, {
    method: "password",
  }).catch(() => {});
  return cred.user;
}

export async function signInWithGoogle(): Promise<User> {
  if (!isGoogleSignInEnabled()) {
    throw new Error("Google sign-in is disabled");
  }
  const provider = new GoogleAuthProvider();
  const cred = await signInWithPopup(auth, provider);
  await appendAuditLog("auth.login", "users", cred.user.uid, {
    method: "google",
  }).catch(() => {});
  return cred.user;
}

export async function signOutUser(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (uid) {
    await appendAuditLog("auth.logout", "users", uid, {}).catch(() => {});
  }
  await signOut(auth);
}

export function subscribeAuth(
  callback: (user: User | null, role: UserRole) => void
): () => void {
  return onIdTokenChanged(auth, async (user) => {
    const role = await getUserRole(user);
    callback(user, role);
  });
}

export async function getIdToken(): Promise<string> {
  const user = auth.currentUser;
  if (!user) throw new Error("Not authenticated");
  return user.getIdToken();
}
