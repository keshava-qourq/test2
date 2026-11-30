import { NavLink, Navigate, Outlet, Route, Routes } from "react-router-dom";

import Register from "@/screens/Register";
import SignIn from "@/screens/SignIn";
import Notes from "@/screens/Notes";
import { getSessionToken } from "@/lib/api";

// AC-007 / AC-008: the screens behind sign-in never render without a session. Signing
// out clears the session before leaving, and an expired one is caught by the screen
// itself on load, but either way landing here with no token sends a visitor to sign in
// instead of their notes.
function RequireSession() {
  if (!getSessionToken()) return <Navigate to="/sign-in" replace />;
  return <Outlet />;
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    "block rounded-[var(--brand-radius)] px-3 py-2 text-sm font-medium transition-colors",
    isActive ? "bg-[var(--brand-hover)] text-[var(--brand-fg)]" : "text-[var(--brand-fg-muted)]",
  ].join(" ");

// The screens behind sign-in render inside the side menu. Login and the other
// screens shown before sign-in render on their own, with no menu around them.
function Shell() {
  return (
    <div className="flex min-h-screen">
      <aside
        className="w-56 shrink-0 border-r p-4"
        style={{
          backgroundColor: "var(--brand-surface)",
          borderColor: "var(--brand-border)",
        }}
      >
        <p
          className="mb-4 px-3 text-sm font-semibold"
          style={{ fontFamily: "var(--brand-font-heading)" }}
        >
          {"test2"}
        </p>
        <nav className="flex flex-col gap-1">
          <NavLink to="/notes" className={navLinkClass}>
            {"Notes"}
          </NavLink>
        </nav>
      </aside>
      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/register" element={<Register />} />
      <Route path="/sign-in" element={<SignIn />} />
      <Route element={<RequireSession />}>
        <Route element={<Shell />}>
          <Route path="/notes" element={<Notes />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/sign-in" replace />} />
    </Routes>
  );
}
