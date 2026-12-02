"use client";
// The admin's moderation tools on the community pages (owner 2026-12-02): on a post or a reply, "Moderate" opens a small
// panel to change the name, the title (community posts) or the text, hide it, delete it, or block the member. Shown only to
// the signed-in owner (app/admin-edit.tsx ownerCheck, the server checks again: app/api/funtimes/forum).
import { useEffect, useState } from "react";
import { ownerCheck } from "../../admin-edit";

/** Whether this browser is the signed-in owner (one check per page view). */
export function useOwner() {
  const [owner, setOwner] = useState(false);
  useEffect(() => { let live = true; ownerCheck().then(a => { if (live) setOwner(a); }); return () => { live = false; }; }, []);
  return owner;
}

export type ModTarget = { kind: "story" | "comment"; id: string; name: string; title?: string; body: string; what: "post" | "reply" };
export type ModDone = { result: "saved" | "hidden" | "deleted" | "blocked"; name: string; title?: string; body: string; renamed: "account" | "post" | null };

export function ModPanel({ t, onDone, onClose, toast }: { t: ModTarget; onDone: (d: ModDone) => void; onClose: () => void; toast: (m: string) => void }) {
  const [name, setName] = useState(t.name), [title, setTitle] = useState(t.title ?? ""), [body, setBody] = useState(t.body), [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const go = async (action: "save" | "hide" | "delete" | "block") => {
    if (busy) return;
    if (action === "delete" && !confirm(t.what === "post" ? "Delete this post and its replies? This can't be undone." : "Delete this reply? This can't be undone.")) return;
    if (action === "block" && !confirm(`Block ${t.name}? Their account can't post, and their posts leave the community.`)) return;
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/funtimes/forum", { method: "POST", headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify({ kind: t.kind, id: t.id, action, ...(action === "save" ? { name: name.trim() !== t.name ? name.trim() : undefined, title: t.title != null ? title : undefined, body } : {}) }) });
      const b = await r.json().catch(() => ({})) as { result?: ModDone["result"]; renamed?: ModDone["renamed"]; error?: string };
      if (!r.ok || !b.result) { setMsg(b.error ?? "That didn't work. Try again?"); return; }
      onDone({ result: b.result, name: name.trim() || t.name, title: t.title != null ? title.trim() : undefined, body: body.trim(), renamed: b.renamed ?? null });
      toast(b.result === "saved" ? (b.renamed === "account" ? "Saved. The member's name changed on all their posts." : "Saved") : b.result === "hidden" ? "Hidden from the site"
        : b.result === "deleted" ? "Deleted" : "Member blocked");
    } catch { setMsg("That didn't work. Try again?"); } finally { setBusy(false); }
  };
  return <div className="modp" role="group" aria-label={`Moderate this ${t.what}`}>
    <div className="mh"><b>Moderate</b><small>Only you see this</small><button type="button" className="x" onClick={onClose} aria-label="Close">×</button></div>
    <label>Name<input value={name} onChange={e => setName(e.target.value)} maxLength={24}/></label>
    {t.title != null && <label>Title<input value={title} onChange={e => setTitle(e.target.value)} maxLength={120}/></label>}
    <label>Text<textarea value={body} onChange={e => setBody(e.target.value)} rows={t.what === "post" ? 6 : 3}/></label>
    <div className="mb"><button type="button" className="pill sm pri" disabled={busy} onClick={() => go("save")}>{busy ? "Saving…" : "Save"}</button>
      <button type="button" className="pill sm" disabled={busy} onClick={() => go("hide")}>Hide</button>
      <button type="button" className="pill sm warn" disabled={busy} onClick={() => go("delete")}>Delete</button>
      <button type="button" className="pill sm warn" disabled={busy} onClick={() => go("block")}>Block member</button></div>
    {msg && <p className="err" role="alert">{msg}</p>}
  </div>;
}
