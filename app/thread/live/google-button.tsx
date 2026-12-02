"use client";
// Google's own "Sign in with Google" button (Google Identity Services), drawn on our page so Google's screen names our domain
// (owner 2026-12-02). Google gives back an ID token; /api/account/google-token signs the player in with it. The nonce: Google
// gets its SHA-256, Supabase gets the raw value and checks they match.
import { useEffect, useRef, useState } from "react";

type Gis = { accounts: { id: { initialize(o: object): void; renderButton(el: HTMLElement, o: object): void } } };
const SRC = "https://accounts.google.com/gsi/client?hl=en";
const load = () => new Promise<Gis>((ok, no) => {
  const w = window as unknown as { google?: Gis }; if (w.google?.accounts?.id) return ok(w.google);
  const s = document.createElement("script"); s.src = SRC; s.async = true;
  s.onload = () => (w.google ? ok(w.google) : no(new Error("gis"))); s.onerror = () => no(new Error("gis")); document.head.appendChild(s);
});
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");

export function GoogleButton({ clientId, next, fallback, width = 320, fallbackClass = "th-google" }: { clientId: string; next: string | null; fallback: string; width?: number; fallbackClass?: string }) {
  const box = useRef<HTMLDivElement>(null), [state, setState] = useState<"loading" | "ready" | "busy" | "failed">("loading"), [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const raw = hex(crypto.getRandomValues(new Uint8Array(24)).buffer), hashed = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw)));
        const g = await load(); if (!live || !box.current) return;
        g.accounts.id.initialize({ client_id: clientId, nonce: hashed, ux_mode: "popup", use_fedcm_for_button: true,
          callback: async (r: { credential?: string }) => {
            if (!r.credential) return; setState("busy"); setErr("");
            try {
              const res = await fetch("/api/account/google-token", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ credential: r.credential, nonce: raw }) });
              if (!res.ok) { const b = await res.json().catch(() => ({})) as { error?: string }; throw new Error(b.error ?? "Google sign-in didn't work. Try again?"); }
              window.location.href = next ? `/account?next=${encodeURIComponent(next)}` : "/account";
            } catch (x) { setErr(x instanceof Error ? x.message : "Google sign-in didn't work. Try again?"); setState("ready"); }
          } });
        g.accounts.id.renderButton(box.current, { type: "standard", theme: "outline", size: "large", shape: "pill", text: "continue_with", logo_alignment: "center", width, locale: "en" });
        setState("ready");
      } catch { if (live) setState("failed"); }
    })();
    return () => { live = false; };
  }, [clientId, next, width]);
  // If Google's script can't load (blocked, offline), the redirect button still works.
  if (state === "failed") return <a className={fallbackClass} href={fallback}>Continue with Google</a>;
  return <div className="th-gis"><div ref={box} aria-busy={state !== "ready"} style={{ minHeight: 44 }}/>{state === "busy" && <span className="th-note">Signing you in…</span>}
    {err && <span className="th-err" role="alert">{err}</span>}</div>;
}
