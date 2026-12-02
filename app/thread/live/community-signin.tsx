"use client";
// The refreshed sign-in page on the community site (owner handoff "pickleballrecs-community-handoff", 2026-12-02,
// prototype/signin.html): "Keep your name", three perks, Continue with Google (Google's own button, google-button.tsx), or an
// email sign-in link (plus the email's 6-digit code for another device). Same routes as the classic panel (account.tsx).
import { useState } from "react";
import { GoogleButton } from "./google-button";
import { forgetAccount } from "./use-account";
import { Fonts, useToast } from "./community-ui";

const G = <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>;
const post = async (url: string, body: object) => {
  const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const b = await r.json().catch(() => ({})) as { error?: string };
  if (!r.ok) throw new Error(b.error || "Something went wrong. Try again?");
};

export function CommunitySignIn({ next, failed, google, googleId }: { next: string | null; failed: boolean; google: boolean; googleId: string | null }) {
  const [email, setEmail] = useState(""), [sent, setSent] = useState(false), [code, setCode] = useState(""), [busy, setBusy] = useState(false), toast = useToast();
  const [error, setError] = useState(failed ? "That sign-in didn't work. Try again (email links work once, for an hour)." : "");
  const gHref = `/api/account/google${next ? `?next=${encodeURIComponent(next)}` : ""}`;
  async function send(e?: React.FormEvent) {
    e?.preventDefault(); setError("");
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { document.getElementById("em")?.focus(); toast.show("Enter a valid email"); return; }
    setBusy(true);
    try { await post("/api/account/login", { email: email.trim(), next: next ?? undefined, website: "" }); setSent(true); }
    catch (x) { setError(x instanceof Error ? x.message : "Could not send the email."); } finally { setBusy(false); }
  }
  async function verify(e: React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try { await post("/api/account/verify", { email: email.trim(), code: code.trim() }); forgetAccount(); window.location.href = next ? `/account?next=${encodeURIComponent(next)}` : "/account"; }
    catch (x) { setError(x instanceof Error ? x.message : "That code didn't work."); setBusy(false); }
  }
  return <div className="cv"><Fonts/><div className="auth"><div className="panel">
    {!sent ? <>
      <h1>Keep your name</h1><p className="lead">An account is optional. Posting with just a name still works.</p>
      <ul className="perks"><li>Your name is yours: nobody else can post as you</li><li>A small member mark on your posts and replies</li><li>Your level and how you play on your profile</li></ul>
      {google && <>{googleId ? <div className="gwrap"><GoogleButton clientId={googleId} next={next} fallback={gHref} width={380} fallbackClass="pill gbtn"/></div>
        : <a className="pill gbtn" href={gHref}>{G}Continue with Google</a>}<div className="or">or use your email</div></>}
      <form onSubmit={send} noValidate><label className="l" htmlFor="em">Email</label>
        <input id="em" className="e" type="email" autoComplete="email" value={email} onChange={e => { setEmail(e.target.value); setError(""); }} placeholder="you@example.com" maxLength={254}/>
        <button type="submit" className="pill pri go" disabled={busy}>{busy ? "Sending…" : "Email me a sign-in link"}</button></form>
      {error && <p className="msg err" role="alert">{error}</p>}
      <p className="fine">No password needed. Your email is only used to sign you in and never shows on the site. <a href="/privacy">Privacy</a></p>
    </> : <div className="sent"><div className="ic" aria-hidden="true">✉</div><h2>Check your email</h2>
      <p>A sign-in link is on its way to <b>{email.trim()}</b>.</p><p>It works once, for an hour.</p>
      <p><button type="button" className="linkb" disabled={busy} onClick={() => send()}>Send again</button>{" · "}<button type="button" className="linkb" onClick={() => { setSent(false); setCode(""); }}>Use another email</button></p>
      <form className="code" onSubmit={verify} noValidate><label className="l" htmlFor="cd">Opened the email on another device? Type its code here.</label>
        <input id="cd" className="e" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e => { setCode(e.target.value.replace(/\D/g, "")); setError(""); }} placeholder="6-digit code" maxLength={10}/>
        <button type="submit" className="pill pri go" disabled={busy || code.length < 6}>{busy ? "Signing in…" : "Sign in"}</button>
        {error && <p className="msg err" role="alert">{error}</p>}</form></div>}
  </div><p className="alt"><a href={next ?? "/forum"}>Continue without an account</a></p></div>{toast.node}</div>;
}
