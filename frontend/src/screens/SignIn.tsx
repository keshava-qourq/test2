// @ts-nocheck -- generated from the approved design under its JS runtime contract; not hand-written TypeScript.
/* eslint-disable @typescript-eslint/no-unused-vars */
import React from "react";

import * as UI from "@/lib/ui";
import { Icons } from "@/lib/icons";
import { brand } from "@/lib/brand";
import { useNavigate } from "@/lib/navigate";
import { api } from "@/api/client";
import { setSessionToken } from "@/lib/api";

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { Button, Input, Label, Checkbox, Separator } = UI;
// eslint-disable-next-line @typescript-eslint/no-unused-vars
const { Check, X, Clock, ArrowRight, AlertCircle } = Icons;

const rgba = (hex, a) => {
  const h = String(hex || "").replace("#", "");
  const full =
    h.length === 3
      ? h
          .split("")
          .map((c) => c + c)
          .join("")
      : h;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return `rgba(0,0,0,${a})`;
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
};

const SESSION_NOTICE = {
  heading: "your session went quiet",
  body: "we signed you out at 09:41 after thirty days without a visit. nothing was lost — every note is exactly where you left it.",
};

const PROMISES = [
  "your notes are private to your account, and only yours",
  "open them on any device you sign in from — laptop, phone, tablet",
  "sessions end quietly when you have been away, so a borrowed screen stays shut",
];

const LEAF_ROWS = [
  { y: 36, rx: 21, ry: 7, tilt: 26 },
  { y: 62, rx: 23, ry: 7.5, tilt: 22 },
  { y: 88, rx: 22, ry: 7, tilt: 19 },
  { y: 114, rx: 19, ry: 6.5, tilt: 17 },
  { y: 140, rx: 15, ry: 5.5, tilt: 15 },
  { y: 164, rx: 11, ry: 4.5, tilt: 13 },
];

export default function Screen() {
  const navigate = useNavigate();
  const ink = brand.primaryColor;
  const accent = brand.accentColor;
  const neutral = brand.neutralColor;
  const bg = brand.backgroundColor;

  const [email, setEmail] = React.useState("rowan.hale@fernmail.co");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [keepSignedIn, setKeepSignedIn] = React.useState(true);
  const [phase, setPhase] = React.useState("idle"); // idle | checking | success
  const [fieldErrors, setFieldErrors] = React.useState({});
  const [formError, setFormError] = React.useState(null); // null | 'credentials' | 'offline'
  const [attempts, setAttempts] = React.useState(0);
  const [noticeOpen, setNoticeOpen] = React.useState(true);
  const [online, setOnline] = React.useState(
    typeof navigator === "undefined" ? true : navigator.onLine !== false,
  );

  const timers = React.useRef([]);

  React.useEffect(() => {
    const goOnline = () => setOnline(true);
    const goOffline = () => setOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  React.useEffect(
    () => () => {
      timers.current.forEach((t) => clearTimeout(t));
      timers.current = [];
    },
    [],
  );

  const busy = phase === "checking" || phase === "success";

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (busy) return;

    const errs = {};
    const trimmed = email.trim();
    if (!trimmed) errs.email = "we need the email address your notes live under.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed))
      errs.email = "that is not an email address yet — check for a missing @ or dot.";
    if (!password) errs.password = "enter your password to carry on.";

    setFieldErrors(errs);
    if (Object.keys(errs).length > 0) {
      setFormError(null);
      return;
    }

    if (!online) {
      setFormError("offline");
      return;
    }

    setFormError(null);
    setPhase("checking");

    try {
      const { data } = await api.POST("/auth/login", {
        body: { email: trimmed, password },
      });

      if (data) {
        setSessionToken(data.token);
        setPhase("success");
        const t2 = setTimeout(() => navigate("notes"), 950);
        timers.current.push(t2);
      } else {
        // AC-006 / NFR-004: one generic message, whichever field was wrong.
        setPhase("idle");
        setAttempts((a) => a + 1);
        setFormError("credentials");
      }
    } catch {
      setPhase("idle");
      setAttempts((a) => a + 1);
      setFormError("credentials");
    }
  };

  const fieldStyle = (invalid) => ({
    borderRadius: "9999px",
    border: "none",
    backgroundColor: invalid ? rgba(accent, 0.12) : rgba(ink, 0.05),
    boxShadow: `inset 0 0 0 1px ${invalid ? rgba(ink, 0.35) : rgba(ink, 0.12)}`,
    color: ink,
    fontFamily: brand.fontBody,
    fontSize: "16px",
  });

  const labelStyle = { color: ink, fontSize: "13px", letterSpacing: "0.06em", fontWeight: 600 };
  const softText = rgba(ink, 0.8);

  const statusMessage =
    phase === "checking"
      ? "checking your details"
      : phase === "success"
        ? "signed in. opening your notes"
        : formError === "credentials"
          ? "we could not match that email and password"
          : formError === "offline"
            ? "you are offline, so sign in is paused"
            : "";

  return (
    <div
      className="min-h-screen w-full"
      style={{ backgroundColor: bg, color: ink, fontFamily: brand.fontBody }}
    >
      <style>{`
        .atrium-focus:focus-visible {
          outline: none;
          box-shadow: 0 0 0 3px ${bg}, 0 0 0 5px ${accent};
        }
        .atrium-field { transition: box-shadow 160ms ease, background-color 160ms ease; }
        .atrium-field:focus {
          outline: none;
          box-shadow: inset 0 0 0 1px ${rgba(ink, 0.3)}, 0 0 0 3px ${bg}, 0 0 0 5px ${accent};
          background-color: ${rgba(ink, 0.03)};
        }
        .atrium-primary { transition: transform 160ms ease, background-color 160ms ease; }
        .atrium-primary:hover:not(:disabled) { background-color: ${rgba(ink, 0.88)}; }
        .atrium-primary:active:not(:disabled) { transform: translateY(1px); }
        .atrium-primary:disabled { opacity: 0.55; cursor: not-allowed; }
        .atrium-quiet { transition: background-color 160ms ease, color 160ms ease; }
        .atrium-quiet:hover { background-color: ${rgba(ink, 0.07)}; }
        .atrium-rise { animation: atrium-rise 260ms ease-out both; }
        @keyframes atrium-rise {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: none; }
        }
        .atrium-spin {
          animation: atrium-spin 760ms linear infinite;
          border-radius: 9999px;
          border: 2px solid ${rgba(bg, 0.35)};
          border-top-color: ${bg};
          width: 16px; height: 16px;
        }
        @keyframes atrium-spin { to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) {
          .atrium-rise, .atrium-spin, .atrium-primary { animation: none !important; transition: none !important; }
        }
      `}</style>

      <header className="mx-auto w-full max-w-5xl px-6 pt-8 sm:pt-10 lg:px-8">
        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 items-center justify-center"
            style={{ backgroundColor: rgba(accent, 0.18), borderRadius: "20px 20px 6px 20px" }}
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
              <path d="M12 21C12 13 15 7 21 4c0 9-4 14-9 15Z" fill={rgba(accent, 0.75)} />
              <path d="M12 21c0-5-2-9-6-11 0 6 2 10 6 11Z" fill={rgba(ink, 0.35)} />
            </svg>
          </span>
          <span className="leading-tight">
            <span
              className="block text-lg"
              style={{ fontFamily: brand.fontHeading, fontStyle: "italic", color: ink }}
            >
              atrium
            </span>
            <span className="block text-xs" style={{ color: softText }}>
              notes, quietly kept
            </span>
          </span>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-5xl grid-cols-1 items-start gap-10 px-6 pb-16 pt-8 sm:pt-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.82fr)] lg:gap-16 lg:px-8">
        {/* ——— sign-in panel: the arch ——— */}
        <section
          className="relative overflow-hidden"
          style={{
            backgroundColor: rgba(ink, 0.05),
            borderRadius: "50% 50% 24px 24px / 23% 23% 24px 24px",
            boxShadow: `0 30px 60px -45px ${rgba(ink, 0.85)}`,
          }}
        >
          <div className="px-7 pb-10 pt-12 sm:px-12 sm:pb-12 sm:pt-14">
            <div className="text-center">
              <svg viewBox="0 0 40 28" className="mx-auto h-7 w-10" fill="none" aria-hidden="true">
                <path
                  d="M20 27V6"
                  stroke={rgba(ink, 0.45)}
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <ellipse
                  cx="12"
                  cy="12"
                  rx="9"
                  ry="3.4"
                  transform="rotate(-22 12 12)"
                  fill={rgba(accent, 0.45)}
                />
                <ellipse
                  cx="28"
                  cy="12"
                  rx="9"
                  ry="3.4"
                  transform="rotate(22 28 12)"
                  fill={rgba(accent, 0.3)}
                />
                <ellipse
                  cx="14"
                  cy="19"
                  rx="7"
                  ry="2.8"
                  transform="rotate(-18 14 19)"
                  fill={rgba(ink, 0.22)}
                />
                <ellipse
                  cx="26"
                  cy="19"
                  rx="7"
                  ry="2.8"
                  transform="rotate(18 26 19)"
                  fill={rgba(ink, 0.16)}
                />
              </svg>
              <h1
                className="mt-4 text-[34px] leading-tight sm:text-[40px]"
                style={{ fontFamily: brand.fontHeading, fontStyle: "italic", color: ink }}
              >
                welcome back
              </h1>
              <p
                className="mx-auto mt-2 max-w-[34ch] text-[15px] leading-relaxed"
                style={{ color: softText }}
              >
                sign in and your notes open where you last left off.
              </p>
            </div>

            {noticeOpen && (
              <div
                className="atrium-rise mt-8 flex items-start gap-3 px-5 py-4"
                style={{ backgroundColor: rgba(accent, 0.14), borderRadius: "20px" }}
              >
                <Clock
                  className="mt-0.5 h-4 w-4 shrink-0"
                  style={{ color: ink }}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <h2 className="text-[14px] font-semibold" style={{ color: ink }}>
                    {SESSION_NOTICE.heading}
                  </h2>
                  <p
                    className="mt-1 text-[13px] leading-relaxed"
                    style={{ color: softText, fontVariantNumeric: "tabular-nums" }}
                  >
                    {SESSION_NOTICE.body}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setNoticeOpen(false)}
                  aria-label="dismiss the session notice"
                  className="atrium-focus atrium-quiet -mr-2 -mt-2 flex h-10 w-10 shrink-0 items-center justify-center"
                  style={{ borderRadius: "9999px", color: ink }}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}

            {formError === "credentials" && (
              <div
                className="atrium-rise mt-6 flex items-start gap-3 px-5 py-4"
                style={{ backgroundColor: rgba(ink, 0.1), borderRadius: "20px" }}
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  style={{ color: ink }}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-[14px] font-semibold" style={{ color: ink }}>
                    we could not match that email and password
                  </p>
                  <p
                    className="mt-1 text-[13px] leading-relaxed"
                    style={{ color: softText, fontVariantNumeric: "tabular-nums" }}
                  >
                    {attempts > 1
                      ? `that is ${attempts} tries. caps lock is the usual culprit — your typing is still here, so just fix the password.`
                      : "both are still as you typed them. check them over and try again."}
                  </p>
                </div>
              </div>
            )}

            {!online && (
              <div
                className="atrium-rise mt-6 flex items-start gap-3 px-5 py-4"
                style={{ backgroundColor: rgba(ink, 0.07), borderRadius: "20px" }}
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  style={{ color: ink }}
                  aria-hidden="true"
                />
                <div>
                  <p className="text-[14px] font-semibold" style={{ color: ink }}>
                    you are offline just now
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed" style={{ color: softText }}>
                    we are keeping what you have typed. sign in will work again the moment the
                    connection returns.
                  </p>
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6">
              <div>
                <Label htmlFor="signin-email" style={labelStyle}>
                  email
                </Label>
                <Input
                  id="signin-email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck="false"
                  value={email}
                  disabled={busy}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (fieldErrors.email) setFieldErrors((f) => ({ ...f, email: undefined }));
                  }}
                  aria-invalid={fieldErrors.email ? "true" : undefined}
                  aria-describedby={fieldErrors.email ? "signin-email-error" : undefined}
                  className="atrium-field mt-2 w-full px-5 py-3.5"
                  style={fieldStyle(Boolean(fieldErrors.email))}
                />
                {fieldErrors.email && (
                  <p
                    id="signin-email-error"
                    className="atrium-rise mt-2 pl-5 text-[13px]"
                    style={{ color: ink }}
                  >
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-3">
                  <Label htmlFor="signin-password" style={labelStyle}>
                    password
                  </Label>
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-pressed={showPassword}
                    className="atrium-focus atrium-quiet px-3 py-2 text-[13px]"
                    style={{ borderRadius: "9999px", color: ink, fontWeight: 600 }}
                  >
                    {showPassword ? "hide password" : "show password"}
                  </button>
                </div>
                <Input
                  id="signin-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  value={password}
                  disabled={busy}
                  placeholder="<your-password>"
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (fieldErrors.password)
                      setFieldErrors((f) => ({ ...f, password: undefined }));
                    if (formError === "credentials") setFormError(null);
                  }}
                  aria-invalid={
                    fieldErrors.password || formError === "credentials" ? "true" : undefined
                  }
                  aria-describedby={fieldErrors.password ? "signin-password-error" : undefined}
                  className="atrium-field mt-2 w-full px-5 py-3.5"
                  style={fieldStyle(Boolean(fieldErrors.password) || formError === "credentials")}
                />
                {fieldErrors.password && (
                  <p
                    id="signin-password-error"
                    className="atrium-rise mt-2 pl-5 text-[13px]"
                    style={{ color: ink }}
                  >
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <div className="flex items-start gap-3 pl-1">
                <Checkbox
                  id="keep-signed-in"
                  checked={keepSignedIn}
                  disabled={busy}
                  onChange={(e) => setKeepSignedIn(e.target.checked)}
                  className="atrium-focus mt-1 h-5 w-5"
                  style={{ accentColor: ink }}
                />
                <div className="min-w-0">
                  <Label
                    htmlFor="keep-signed-in"
                    className="block"
                    style={{ ...labelStyle, letterSpacing: 0 }}
                  >
                    keep me signed in on this device
                  </Label>
                  <p className="mt-1 text-[13px] leading-relaxed" style={{ color: softText }}>
                    leave it off on a shared screen — we end the session as soon as you close the
                    tab.
                  </p>
                </div>
              </div>

              <Button
                type="submit"
                disabled={busy || !online}
                className="atrium-primary atrium-focus flex w-full items-center justify-center gap-2.5 px-6 py-4 text-[16px]"
                style={{
                  backgroundColor: ink,
                  color: bg,
                  border: "none",
                  borderRadius: "9999px",
                  fontWeight: 600,
                  boxShadow: `inset 0 0 0 1px ${rgba(accent, 0.55)}`,
                }}
              >
                {phase === "checking" && <span className="atrium-spin" aria-hidden="true" />}
                {phase === "success" && <Check className="h-4 w-4" aria-hidden="true" />}
                <span>
                  {phase === "checking"
                    ? "checking your details…"
                    : phase === "success"
                      ? "opening your notes…"
                      : "sign in to my notes"}
                </span>
              </Button>

              <p aria-live="polite" className="sr-only">
                {statusMessage}
              </p>
            </form>

            <div className="mt-8" style={{ color: rgba(ink, 0.14) }}>
              <Separator />
            </div>

            <div className="mt-6 flex flex-col items-center gap-2 pb-2 text-center sm:flex-row sm:justify-center sm:gap-3">
              <p className="text-[14px]" style={{ color: softText }}>
                first time at atrium?
              </p>
              <Button
                type="button"
                onClick={() => navigate("register")}
                className="atrium-focus atrium-quiet inline-flex items-center gap-2 px-5 py-2.5 text-[14px]"
                style={{
                  backgroundColor: "transparent",
                  color: ink,
                  border: "none",
                  borderRadius: "9999px",
                  boxShadow: `inset 0 0 0 1px ${rgba(ink, 0.25)}`,
                  fontWeight: 600,
                }}
              >
                create an account
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </section>

        {/* ——— the quiet side ——— */}
        <section className="lg:pt-6">
          <div
            className="relative overflow-hidden px-7 py-9 sm:px-9"
            style={{ backgroundColor: rgba(ink, 0.06), borderRadius: "24px" }}
          >
            <svg
              viewBox="0 0 120 200"
              className="absolute -right-6 -top-4 h-56 w-32 opacity-80 sm:h-64"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M60 198C58 150 57 86 60 14"
                stroke={rgba(ink, 0.3)}
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              {LEAF_ROWS.map((leaf) => (
                <g key={leaf.y}>
                  <ellipse
                    cx={60 - leaf.rx * 0.8}
                    cy={leaf.y}
                    rx={leaf.rx}
                    ry={leaf.ry}
                    transform={`rotate(${-leaf.tilt} ${60 - leaf.rx * 0.8} ${leaf.y})`}
                    fill={rgba(accent, 0.3)}
                  />
                  <ellipse
                    cx={60 + leaf.rx * 0.8}
                    cy={leaf.y + 10}
                    rx={leaf.rx}
                    ry={leaf.ry}
                    transform={`rotate(${leaf.tilt} ${60 + leaf.rx * 0.8} ${leaf.y + 10})`}
                    fill={rgba(ink, 0.16)}
                  />
                </g>
              ))}
            </svg>

            <div className="relative max-w-[32ch]">
              <h2
                className="text-[24px] leading-snug"
                style={{ fontFamily: brand.fontHeading, fontStyle: "italic", color: ink }}
              >
                the same notes, whichever device you open
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed" style={{ color: softText }}>
                sign in on the laptop at home and the phone in your pocket shows the note you were
                last writing — the saved version, not a copy.
              </p>

              <ul className="mt-7 space-y-4">
                {PROMISES.map((line) => (
                  <li key={line} className="flex items-start gap-3">
                    <span
                      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center"
                      style={{ backgroundColor: rgba(accent, 0.25), borderRadius: "9999px" }}
                      aria-hidden="true"
                    >
                      <Check className="h-3.5 w-3.5" style={{ color: ink }} />
                    </span>
                    <span className="text-[14px] leading-relaxed" style={{ color: softText }}>
                      {line}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 px-2">
            <span
              className="inline-flex items-center gap-2 text-[13px]"
              style={{ color: softText }}
            >
              <span
                className="h-2 w-2"
                style={{
                  backgroundColor: online ? accent : rgba(ink, 0.3),
                  borderRadius: "9999px",
                }}
                aria-hidden="true"
              />
              {online ? "atrium is reachable" : "waiting for a connection"}
            </span>
            <span
              className="text-[13px]"
              style={{ color: softText, fontVariantNumeric: "tabular-nums" }}
            >
              sessions expire after 30 days of quiet
            </span>
          </div>
        </section>
      </main>
    </div>
  );
}
