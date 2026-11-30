// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";
import { setSessionToken } from "@/lib/api";

const PRODUCT = "test2";
const SCREEN = "Create account";
const GENERIC_ERROR = "something went wrong on our end — please try again.";
const tint = (pct) => `color-mix(in srgb, ${brand.primaryColor} ${pct}%, ${brand.backgroundColor})`;

export default function Screen() {
  const navigate = useNavigate();
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [errors, setErrors] = React.useState({});
  const [formError, setFormError] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const pill = {
    borderRadius: 999,
    border: 0,
    backgroundColor: tint(8),
    color: brand.primaryColor,
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setErrors({});
    setFormError("");
    setSubmitting(true);
    try {
      const { data, error, response } = await api.POST("/auth/register", {
        body: { email: email.trim(), password },
      });

      if (data) {
        setSessionToken(data.token);
        setDone(true);
        return;
      }

      const detail = error && error.detail;
      const status = response ? response.status : undefined;

      if (status === 409) {
        setErrors({
          email: (detail && detail.message) || "this email is already in use — sign in instead",
        });
      } else if (status === 422) {
        const message = (detail && detail.message) || "this field needs correcting";
        if (detail && detail.field === "password") {
          setErrors({ password: message });
        } else {
          setErrors({ email: message });
        }
      } else {
        setFormError(GENERIC_ERROR);
      }
    } catch {
      setFormError(GENERIC_ERROR);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="flex min-h-screen flex-col"
      style={{ color: brand.primaryColor, fontFamily: brand.fontBody }}
    >
      <header className="px-10 py-5" style={{ backgroundColor: tint(10) }}>
        <p className="text-lg italic" style={{ fontFamily: brand.fontHeading }}>
          {PRODUCT}
        </p>
      </header>

      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <main
          className="w-full max-w-md px-9 pb-9 pt-16 text-center"
          style={{ backgroundColor: tint(6), borderRadius: "170px 170px 24px 24px" }}
        >
          <h1 className="text-3xl italic" style={{ fontFamily: brand.fontHeading }}>
            {SCREEN}
          </h1>
          <p className="mt-2 text-sm lowercase" style={{ color: brand.neutralColor }}>
            a quiet place for your notes — free, no card ever
          </p>
          {done ? (
            <div className="mt-10 space-y-6">
              <p role="status" className="text-xl italic" style={{ fontFamily: brand.fontHeading }}>
                your notebook is ready, {email.trim().split("@")[0]}.
              </p>
              <button
                type="button"
                onClick={() => navigate("notes")}
                className="h-12 w-full text-sm font-semibold transition-opacity hover:opacity-90"
                style={{
                  borderRadius: 999,
                  backgroundColor: brand.accentColor,
                  color: brand.backgroundColor,
                }}
              >
                Open my notes
              </button>
            </div>
          ) : (
            <form className="mt-8 space-y-4 text-left" onSubmit={handleSubmit} noValidate>
              <div className="space-y-1">
                <label
                  htmlFor="at-email"
                  className="block pl-4 text-xs lowercase"
                  style={{ color: brand.neutralColor }}
                >
                  email
                </label>
                <input
                  id="at-email"
                  type="email"
                  autoComplete="email"
                  required
                  disabled={submitting}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                  }}
                  aria-invalid={errors.email ? "true" : undefined}
                  aria-describedby={errors.email ? "at-email-error" : undefined}
                  className="h-12 w-full px-5 text-sm outline-none"
                  style={pill}
                />
                {errors.email ? (
                  <p
                    id="at-email-error"
                    className="pl-4 text-xs font-semibold lowercase"
                    style={{ color: brand.primaryColor }}
                  >
                    {errors.email}
                  </p>
                ) : null}
              </div>
              <div className="space-y-1">
                <label
                  htmlFor="at-password"
                  className="block pl-4 text-xs lowercase"
                  style={{ color: brand.neutralColor }}
                >
                  password
                </label>
                <input
                  id="at-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  disabled={submitting}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                  }}
                  aria-invalid={errors.password ? "true" : undefined}
                  aria-describedby={errors.password ? "at-password-error" : undefined}
                  className="h-12 w-full px-5 text-sm outline-none"
                  style={pill}
                />
                {errors.password ? (
                  <p
                    id="at-password-error"
                    className="pl-4 text-xs font-semibold lowercase"
                    style={{ color: brand.primaryColor }}
                  >
                    {errors.password}
                  </p>
                ) : null}
              </div>
              {formError ? (
                <p
                  role="alert"
                  className="pl-4 text-xs font-semibold lowercase"
                  style={{ color: brand.primaryColor }}
                >
                  {formError}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={submitting}
                className="h-12 w-full text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-60"
                style={{
                  borderRadius: 999,
                  backgroundColor: brand.accentColor,
                  color: brand.backgroundColor,
                }}
              >
                {submitting ? "Creating your account…" : "Create my account"}
              </button>
            </form>
          )}
          <p className="mt-7 text-xs lowercase" style={{ color: brand.neutralColor }}>
            already keeping notes here?{" "}
            <button
              type="button"
              onClick={() => navigate("sign-in")}
              className="italic underline underline-offset-4"
              style={{ color: brand.primaryColor, fontFamily: brand.fontHeading }}
            >
              sign in
            </button>
          </p>
        </main>
      </div>
    </div>
  );
}
