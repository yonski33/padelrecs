"use client";
// PickleballRecs community: start a post (/forum/new) in the refreshed look (owner handoff "pickleballrecs-community-handoff",
// 2026-12-02, prototype/newpost.html): your name (guests post under a name, remembered on the device), optional flair,
// title (6 to 120 characters, live counter), optional body, up to 3 paddles. Saves through /api/forum (db/forum-posts.ts:
// auto-checked, a clean post is live at once), then shows "Posted!" with a link to the post.
import { useEffect, useRef, useState } from "react";
import { FORUM_BODY, FORUM_PADDLES_MAX, FORUM_TITLE, KIND, type ForumKind } from "../../../lib/thread/forum";
import { NAME_MAX, NAME_MIN } from "../../../lib/thread/display-name";
import { useAccountState, signInHref } from "./use-account";
import { savedName, saveName } from "./name";
import { FLAIR, FLAIR_PICK, PaddleTags, Rules, useToast, type TagPaddle } from "./community-ui";

export type NewPaddle = { id: string; slug: string; name: string; pic: string | null };
const HINT: Record<ForumKind, string> = { question: "e.g. First paddle for a 3.0 under $150?", review: "e.g. Coral Pro after three months: soft hands, some dead spots",
  tip: "e.g. Lead tape at 3 and 9 fixed the twist", bag: "e.g. My bag after a year of trying everything", deal: "e.g. First paddle for a 3.0 under $150?", discussion: "e.g. Is thermoformed worth it for a 3.5?" };

export function CommunityNew({ paddles }: { paddles: NewPaddle[] }) {
  const me = useAccountState(), token = useRef(""), toast = useToast(), out = me === null;
  const [kind, setKind] = useState<ForumKind | null>(null), [title, setTitle] = useState(""), [body, setBody] = useState(""), [tags, setTags] = useState<TagPaddle[]>([]);
  const [titleErr, setTitleErr] = useState(false), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false), [signIn, setSignIn] = useState("/account"), [name, setName] = useState("");
  const [done, setDone] = useState<{ slug: string | null; tagged: boolean } | null>(null);
  // ?paddle=<id or slug> (from a paddle page), ?t= a title, ?type= a flair: the proxy drops the query on the server.
  useEffect(() => { const u = new URLSearchParams(location.search), w = u.get("paddle"), t = u.get("t"), k = u.get("type") as ForumKind | null;
    const p = w ? paddles.find(x => x.id === w || x.slug === w) : undefined; if (p) setTags([p]); if (t) setTitle(t.slice(0, FORUM_TITLE.max)); if (k && k in KIND && k !== "deal") setKind(k); }, [paddles]);
  useEffect(() => { setName(savedName()); setSignIn(signInHref()); fetch("/api/forum?token=1", { cache: "no-store" }).then(r => r.ok ? r.json() : null)
    .then((b: { token?: string } | null) => { token.current = b?.token ?? ""; }).catch(() => {}); }, []);
  const send = async () => {
    if (busy) return;
    if (out && name.trim().length < NAME_MIN) { document.getElementById("nn")?.focus(); toast.show("Add your name first"); return; }
    if (title.trim().length < FORUM_TITLE.min) { setTitleErr(true); document.getElementById("nt")?.focus(); return; }
    setBusy(true); setMsg("");
    try {
      const r = await fetch("/api/forum", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ title: title.trim(), body: body.trim(), kind, rackets: tags.map(t => t.id), formToken: token.current, website: "", ...(out ? { name: name.trim() } : {}) }) });
      const b = await r.json().catch(() => ({})) as { status?: string; slug?: string; error?: string };
      if (r.ok && out) saveName(name);
      if (r.ok) { setDone({ slug: b.status === "live" && b.slug ? b.slug : null, tagged: tags.length > 0 }); window.scrollTo({ top: 0 }); return; }
      setMsg(b.error ?? "Could not post that. Try again?");
    } catch { setMsg("Could not post that. Try again?"); } finally { setBusy(false); }
  };
  return <div className="cv"><div className="page">
    <main style={{ paddingTop: 0 }}>
      <div className="crumbs" style={{ paddingBottom: 0 }}><a href="/forum">Community</a> › New post</div>
      <div className="nhero"><h1>Start a <span className="hl">post</span></h1><p>Ask a question, share a tip, review your paddle or show your bag.</p></div>
      <div className="panel">{done ? <div className="done2"><div className="ic" aria-hidden="true">✓</div><h2>Posted!</h2>
        <p>{done.slug ? (done.tagged ? "It’s live in the community and on the paddle pages you tagged." : "It’s live in the community.") : "Thanks! It shows once it’s checked."}</p>
        <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>{done.slug && <a className="pill pri" href={`/forum/${done.slug}`}>See your post</a>}
          <a className="pill" href="/forum">Back to the community</a></div></div> : <fieldset disabled={me === "checking"} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
        {out ? <div className="f"><label htmlFor="nn">Your name</label>
          <input id="nn" className="in" value={name} onChange={e => setName(e.target.value)} maxLength={NAME_MAX} placeholder="e.g. Hugo" autoComplete="nickname"/>
          <div className="hint"><span>No account needed. Have one? <a href={signIn}>Sign in</a> to post under your member name.</span></div></div>
          : me !== "checking" && <div className="f"><span className="lbl">Posting as</span><span style={{ fontSize: 15, fontWeight: 600 }}>{me.name}</span> <span className="mem">✓ Member</span></div>}
        <div className="f"><span className="lbl">Flair <small>(optional)</small></span><div className="chips">{FLAIR_PICK.map(k =>
          <button key={k} type="button" className="chip" aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}>{FLAIR[k]}</button>)}</div></div>
        <div className="f"><label htmlFor="nt">Title</label>
          <input id="nt" className="in big" value={title} onChange={e => { setTitle(e.target.value); if (e.target.value.trim().length >= FORUM_TITLE.min) setTitleErr(false); }} maxLength={FORUM_TITLE.max}
            placeholder={HINT[kind ?? "question"]} aria-invalid={titleErr || undefined}/>
          <div className="hint"><span className="err">{titleErr ? "Add a title people can answer" : ""}</span><span>{`${title.length}/${FORUM_TITLE.max}`}</span></div></div>
        <div className="f"><label htmlFor="nb">Your post <small>(optional)</small></label>
          <textarea id="nb" value={body} onChange={e => setBody(e.target.value)} maxLength={FORUM_BODY.max}
            placeholder="Say your level and what you play, then the details: what you tried, what you noticed, what you want to know."/></div>
        <div className="f"><span className="lbl">Paddles <small>{`(optional, up to ${FORUM_PADDLES_MAX})`}</small></span>
          <PaddleTags paddles={paddles} tags={tags} setTags={setTags} max={FORUM_PADDLES_MAX} placeholder={`🏓 Search ${Math.floor(paddles.length / 100) * 100 || paddles.length}+ paddles…`}/></div>
        {msg && <p className="err" role="alert" style={{ margin: "0 0 12px", fontSize: 14 }}>{msg}</p>}
        <div className="foot"><small>Be kind. Posts that break the house rules are removed.</small>
          <div className="btns"><a className="pill" href="/forum" style={{ height: 42, padding: "0 22px", fontSize: 15, justifyContent: "center" }}>Cancel</a>
            <button type="button" className="pill pri" disabled={busy} onClick={send}>{busy ? "Posting…" : "Post"}</button></div></div>
      </fieldset>}</div>
    </main>
    <aside className="show-m"><div className="side">
      <div className="card"><h3>Good posts</h3><ul><li>A clear title people can answer</li><li>Your level and the paddle you play now</li><li>What you tried and what happened</li></ul></div>
      <Rules/>
    </div></aside>
  </div>{toast.node}</div>;
}
