import { Navigate } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "../context/AuthContext";
import type { UserRole } from "../services/auth";

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: Exclude<UserRole, "">[];
}

export function ProtectedRoute({
  children,
  allowedRoles,
}: ProtectedRouteProps) {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-slate-400 text-sm">
        Checking session...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(role as Exclude<UserRole, "">)) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="rounded-xl border border-rose-500/30 bg-rose-950/30 p-6 text-center max-w-md">
          <h1 className="text-lg font-semibold text-rose-200">Access Denied</h1>
          <p className="text-sm text-rose-300/80 mt-1">
            Your role ({role || "none"}) does not have permission to view this
            page.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
