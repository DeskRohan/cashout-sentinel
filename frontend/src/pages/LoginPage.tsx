import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Shield } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  isGoogleSignInEnabled,
  signInWithEmail,
  signInWithGoogle,
} from "../services/auth";

export function LoginPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      await signInWithEmail(email.trim(), password);
      navigate("/dashboard", { replace: true });
    } catch {
      setError("Invalid credentials or account disabled.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogle() {
    setError("");
    setSubmitting(true);
    try {
      await signInWithGoogle();
      navigate("/dashboard", { replace: true });
    } catch {
      setError("Invalid credentials or account disabled.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen topo-bg flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-[6px] border border-[#E3E0D5] bg-white p-7 shadow-sm space-y-6">
        <header className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-[6px] bg-[#1F3D2B] text-white flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#B08D3C]">
              SIH26184 · MHA / I4C
            </p>
            <h1 className="text-xl font-bold text-[#1A1F1C] mt-0.5">
              CashOut Sentinel
            </h1>
            <p className="text-xs text-[#5A645E] mt-1">
              Sign in with your authorized law-enforcement or banking account.
            </p>
          </div>
        </header>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-medium text-[#1A1F1C] mb-1"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-2 text-sm text-[#1A1F1C]"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-medium text-[#1A1F1C] mb-1"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-[6px] border border-[#E3E0D5] bg-white px-3 py-2 text-sm text-[#1A1F1C]"
            />
          </div>

          {error && (
            <div className="rounded-[6px] border border-[#B3261E]/30 bg-[#B3261E]/10 p-3 text-xs text-[#B3261E]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-[6px] bg-[#1F3D2B] hover:bg-[#173021] disabled:opacity-50 px-4 py-2 text-sm font-medium text-white transition-colors duration-150"
          >
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>

        {isGoogleSignInEnabled() && (
          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogle}
            className="w-full rounded-[6px] border border-[#E3E0D5] bg-white hover:bg-[#F7F6F0] px-4 py-2 text-sm font-medium text-[#1A1F1C] transition-colors duration-150"
          >
            Sign in with Google
          </button>
        )}
      </div>
    </main>
  );
}
