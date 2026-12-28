import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../lib/firebase";

export async function appendAuditLog(
  action: string,
  entity: string,
  entityId: string,
  details: Record<string, unknown> = {}
): Promise<void> {
  const user = auth.currentUser;
  if (!user) return;
  await addDoc(collection(db, "auditLogs"), {
    actorUid: user.uid,
    actorEmail: user.email || "",
    action,
    entity,
    entityId,
    details,
    createdAt: serverTimestamp(),
  });
}
