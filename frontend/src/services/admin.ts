import { getIdToken, type UserRole } from "./auth";

export interface ManagedUser {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  disabled: boolean;
}

function scoringBaseUrl(): string {
  return (
    import.meta.env.VITE_SCORING_API_URL || "http://localhost:8000"
  ).replace(/\/$/, "");
}

async function authHeaders(): Promise<HeadersInit> {
  const token = await getIdToken();
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export async function listUsers(): Promise<ManagedUser[]> {
  const res = await fetch(`${scoringBaseUrl()}/admin/users`, {
    headers: await authHeaders(),
  });
  if (!res.ok) {
    throw new Error(`Failed to load users (${res.status})`);
  }
  const data = await res.json();
  return data.users || [];
}

export async function createUser(input: {
  email: string;
  password: string;
  displayName: string;
  role: Exclude<UserRole, "">;
}): Promise<ManagedUser> {
  const res = await fetch(`${scoringBaseUrl()}/admin/users`, {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify(input),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || `Failed to create user (${res.status})`);
  }
  return res.json();
}

export async function setUserRole(
  uid: string,
  role: Exclude<UserRole, "">
): Promise<void> {
  const res = await fetch(`${scoringBaseUrl()}/admin/users/${uid}/role`, {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify({ role }),
  });
  if (!res.ok) {
    throw new Error(`Failed to update role (${res.status})`);
  }
}

export async function setUserStatus(
  uid: string,
  disabled: boolean
): Promise<void> {
  const res = await fetch(`${scoringBaseUrl()}/admin/users/${uid}/status`, {
    method: "POST",
    headers: await authHeaders(),
    body: JSON.stringify({ disabled }),
  });
  if (!res.ok) {
    throw new Error(`Failed to update status (${res.status})`);
  }
}
