// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";

const PRODUCT = "test2";
const SCREEN = "Create account";
const REGISTERED_EMAILS = ["mara.ellis@fieldnotes.co", "j.okonkwo@hazelmail.com"];
const tint = (pct) => `color-mix(in srgb, ${brand.primaryColor} ${pct}%, ${brand.backgroundColor})`;

export default function Screen() {
  const navigate = useNavigate();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [errors, setErrors] = React.useState({});
  const [done, setDone] = React.useState(false);
  const pill = { borderRadius: 999, border: 0, backgroundColor: tint(8), color: brand.primaryColor };

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = {};
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      next.email = "this needs to look like an email address, such as name@example.com";
    } else if (REGISTERED_EMAILS.includes(trimmed.toLowerCase())) {
      next.email = "this email is already in use — sign in instead";
    }
    if (password.length < 8) {
      next.password = "this needs at least 8 characters";
    }
    setErrors(next);
    if (Object.keys(next).length === 0) setDone(true);
  };

  return (
    <div className="flex min-h-screen flex-col" style={{ color: brand.primaryColor, fontFamily: brand.fontBody }}>
      <header className="px-10 py-5" style={{ backgroundColor: tint(10) }}>
        <p className="text-lg italic" style={{ fontFamily: brand.fontHeading }}>{PRODUCT}</p>
      </header>

      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <main className="w-full max-w-md px-9 pb-9 pt-16 text-center" style={{ backgroundColor: tint(6), borderRadius: "170px 170px 24px 24px" }}>
          <h1 className="text-3xl italic" style={{ fontFamily: brand.fontHeading }}>{SCREEN}</h1>
          <p className="mt-2 text-sm lowercase" style={{ color: brand.neutralColor }}>a quiet place for your notes — free, no card ever</p>
          {done ? (
            <div className="mt-10 space-y-6">
              <p role="status" className="text-xl italic" style={{ fontFamily: brand.fontHeading }}>your notebook is ready, {email.trim().split("@")[0]}.</p>
              <button type="button" onClick={() => navigate("notes")} className="h-12 w-full text-sm font-semibold transition-opacity hover:opacity-90" style={{ borderRadius: 999, backgroundColor: brand.accentColor, color: brand.backgroundColor }}>
                Open my notes
              </button>
            </div>
          ) : (
            <form className="mt-8 space-y-4 text-left" onSubmit={handleSubmit} noValidate>
              <div className="space-y-1">
                <label htmlFor="at-email" className="block pl-4 text-xs lowercase" style={{ color: brand.neutralColor }}>email</label>
                <input id="at-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} aria-invalid={errors.email ? "true" : undefined} aria-describedby={errors.email ? "at-email-error" : undefined} className="h-12 w-full px-5 text-sm outline-none" style={pill} />
                {errors.email ? (
                  <p id="at-email-error" className="pl-4 text-xs font-semibold lowercase" style={{ color: brand.primaryColor }}>{errors.email}</p>
                ) : null}
              </div>
              <div className="space-y-1">
                <label htmlFor="at-password" className="block pl-4 text-xs lowercase" style={{ color: brand.neutralColor }}>password · at least 8 characters</label>
                <input id="at-password" type="password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={errors.password ? "true" : undefined} aria-describedby={errors.password ? "at-password-error" : undefined} className="h-12 w-full px-5 text-sm outline-none" style={pill} />
                {errors.password ? (
                  <p id="at-password-error" className="pl-4 text-xs font-semibold lowercase" style={{ color: brand.primaryColor }}>{errors.password}</p>
                ) : null}
              </div>
              <button type="submit" className="h-12 w-full text-sm font-semibold transition-opacity hover:opacity-90" style={{ borderRadius: 999, backgroundColor: brand.accentColor, color: brand.backgroundColor }}>
                Create my account
              </button>
            </form>
          )}
          <p className="mt-7 text-xs lowercase" style={{ color: brand.neutralColor }}>
            already keeping notes here? <button type="button" onClick={() => navigate("sign-in")} className="italic underline underline-offset-4" style={{ color: brand.primaryColor, fontFamily: brand.fontHeading }}>sign in</button>
          </p>
        </main>
      </div>
    </div>
  );
}
