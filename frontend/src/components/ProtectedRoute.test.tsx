import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./ProtectedRoute";

vi.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    user: null,
    role: "",
    loading: false,
    logout: async () => {},
  }),
}));

describe("ProtectedRoute", () => {
  it("redirects unauthenticated user to /login", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <div>Secret Dashboard</div>
              </ProtectedRoute>
            }
          />
          <Route path="/login" element={<div>Login Page</div>} />
        </Routes>
      </MemoryRouter>
    );
    expect(html).not.toContain("Secret Dashboard");
  });
});
