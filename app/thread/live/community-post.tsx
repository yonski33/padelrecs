"use client";
// PickleballRecs community post page in the live design (owner mock "Post page (live homepage style)", 2026-12-02): the mock's
// markup and class names (crumbs, op, pcard, myvote, body, acts2, rh, rp/kids, rbox2, reply, side-p, more2, rules) and its
// own stylesheet (community-post.css, scoped to .lvt). Replies post through the live comments route on the post's own page
// (forum-data.ts ForumThread.page), so a paddle-page post's replies show on the paddle page too. "I play the <paddle>" saves
// the "Plays it" badge (drizzle/0043). Real counts only.
import { useEffect, useRef, useState } from "react";
import { useAccount, signInHref } from "./use-account";
import { avOf, ini } from "./community-hub";
import { memberHref, memberSlug } from "../../../lib/thread/forum";

export type PostReply = { id: string; who: string; level: string | null; ago: string; at: string; body: string; playsIt: boolean; kids: PostReply[] };
export type PostView = { page: string; parentId: string | null; /** replies to a reply: a real child (review, story pages) or an "@Name" reply under the post */ childReplies: boolean;
  kind: { tag: string; fg: string; bg: string }; crumbType: { label: string; href: string }; title: string; paras: string[]; who: string; level: string | null; ago: string;
  playsIt: boolean; vote: string | null;
  paddle: { name: string; short: string; href: string; pic: string | null; pos: number; mix: number; neg: number } | null;
  replies: PostReply[]; more: { href: string; title: string; note: string }[]; moreAll: { href: string; n: number } | null; similar: { href: string; title: string; note: string }[] };
const Av = ({ n }: { n: string }) => <span className="av" style={{ background: avOf(n) }}>{ini(n)}</span>;
const Bar = ({ p }: { p: { pos: number; mix: number; neg: number } }) => <span className="bar" style={{ display: "flex" }}>
  <i style={{ flex: p.pos, background: "#22c55e" }}/><i style={{ flex: p.mix, background: "#facc15" }}/><i style={{ flex: p.neg, background: "#ef4444" }}/></span>;

/** profiles: the member slugs with a profile page (community posters); other names show without a link. */
export function CommunityPost({ d, profiles = [] }: { d: PostView; profiles?: string[] }) {
  const Who = ({ n }: { n: string }) => profiles.includes(memberSlug(n)) ? <a className="who" href={memberHref(n)}>{n}</a> : <>{n}</>;
  const me = useAccount(), token = useRef(""), [sort, setSort] = useState<"old" | "new">("old"), [open, setOpen] = useState<string | null>(null);
  const [text, setText] = useState(""), [kid, setKid] = useState(""), [own, setOwn] = useState(false), [name, setName] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<PostReply[]>([]), [mineKids, setMineKids] = useState<Record<string, PostReply[]>>({});
  // The sign-in link reads the address, so it is filled in after load (the server's HTML has no address to read).
  const [signIn, setSignIn] = useState("/account"); useEffect(() => setSignIn(signInHref("#reply")), []);
  useEffect(() => { fetch(`/api/comments?page=${encodeURIComponent(d.page)}&token=1`, { cache: "no-store" }).then(r => r.ok ? r.json() : null)
    .then((b: { token?: string } | null) => { token.current = b?.token ?? ""; }).catch(() => {}); }, [d.page]);
  const list = [...d.replies, ...mine].map(r => ({ ...r, kids: [...r.kids, ...(mineKids[r.id] ?? [])] }));
  if (sort === "new") list.reverse();
  const n = list.reduce((s, r) => s + 1 + r.kids.length, 0);
  const send = async (body: string, to: PostReply | null) => {
    if (busy) return false;
    if (body.trim().length < 2) { setMsg("Write a reply first."); return false; }
    if (!me && !name.trim()) { setMsg("Add your name so players know who's replying."); document.getElementById("rname")?.focus(); return false; }
    setBusy(true); setMsg("");
    const text2 = to && !d.childReplies ? `@${to.who.replace(/\s+/g, "")} ${body.trim()}` : body.trim();
    try {
      const r = await fetch("/api/comments", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ page: d.page,
        parentId: to && d.childReplies ? to.id : d.parentId, alias: me?.name ?? name.trim(), body: text2, playsIt: !!d.paddle && own, formToken: token.current, website: "" }) });
      const b = await r.json().catch(() => ({})) as { status?: string; error?: string };
      if (r.status === 201 && b.status === "approved") {
        const x: PostReply = { id: `new-${Date.now()}`, who: me?.name ?? name.trim(), level: me?.level ?? null, ago: "just now", at: new Date().toISOString(), body: body.trim(), playsIt: !!d.paddle && own, kids: [] };
        if (to) setMineKids(m => ({ ...m, [to.id]: [...(m[to.id] ?? []), x] })); else { setMine(m => [...m, x]); setSort("old"); }
        return true;
      }
      setMsg(r.ok ? "Thanks! Your reply shows once it's checked." : b.error ?? "Could not post that. Try again?"); return r.ok;
    } catch { setMsg("Could not post that. Try again?"); return false; } finally { setBusy(false); }
  };
  const goReply = () => { document.getElementById("reply")?.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => document.getElementById("rin")?.focus({ preventScroll: true }), 350); };
  const share = () => { navigator.clipboard?.writeText(location.href).then(() => setMsg("Link copied."), () => {}); };
  const one = (r: PostReply, isKid: boolean) => <div key={r.id} className="rp" id={`r-${r.id}`}><Av n={r.who}/><div>
    <div className="h"><b><Who n={r.who}/></b>{r.playsIt && <span className="own">Plays it</span>}{r.level && <span className="lvl">{r.level}</span>}<span>{r.ago}</span></div><p>{r.body}</p>
    {!isKid && <><button type="button" className="lk" onClick={() => { setOpen(open === r.id ? null : r.id); setKid(""); }}>Reply</button>
      {r.kids.length > 0 && <div className="kids">{r.kids.map(k => one(k, true))}</div>}
      {open === r.id && <div className="rbox2"><input id="kin" autoFocus value={kid} onChange={e => setKid(e.target.value)} placeholder={`Reply to ${r.who}…`} maxLength={2000}
        onKeyDown={async e => { if (e.key === "Enter" && await send(kid, r)) { setKid(""); setOpen(null); } }}/>
        <button type="button" className="btn n" disabled={busy} onClick={async () => { if (await send(kid, r)) { setKid(""); setOpen(null); } }}>Reply</button></div>}</>}
  </div></div>;
  return <div className="lvt"><main className="wrap">
    <div className="crumbs"><a href="/forum">Community</a>{" › "}<a href={d.crumbType.href}>{d.crumbType.label}</a>{` › ${d.paddle?.name ?? d.title}`}</div>
    <div className="lay"><div>
      <article className="panel"><div className="op"><Av n={d.who}/><div>
        <div className="h"><span className="tq" style={{ color: d.kind.fg, background: d.kind.bg }}>{d.kind.tag}</span><b><Who n={d.who}/></b>{d.playsIt && <span className="own">Plays it</span>}
          {d.level && <span className="lvl">{d.level}</span>}<span>{d.ago}</span></div>
        <h1>{d.title}</h1>
        {d.paddle && <a className="pcard" href={d.paddle.href}>{d.paddle.pic ? <img src={d.paddle.pic} alt=""/> : <span/>}<span><strong>{d.paddle.name}</strong><Bar p={d.paddle}/>
          <small>{`${d.paddle.pos + d.paddle.mix + d.paddle.neg} player opinions · ${d.paddle.pos} loved`}</small></span><em>See the paddle ›</em></a>}
        {d.vote && <div className="myvote"><i/>{`${d.who} voted “${d.vote}”`}</div>}
        <div className="body">{d.paras.map((p, i) => <p key={i}>{p}</p>)}</div>
        <div className="acts2"><button type="button" className="btn n" onClick={goReply}>Reply</button><button type="button" className="lk m" onClick={share}>Share</button>
          <a className="lk m" href="/contact">Report</a></div>
      </div></div></article>
      <section className="panel"><div className="rh"><h2 id="rc">{`${n} ${n === 1 ? "reply" : "replies"}`}</h2>
        {n > 1 && <select id="sort" aria-label="Sort replies" value={sort} onChange={e => setSort(e.target.value as "old" | "new")}><option value="old">Oldest first</option><option value="new">Newest first</option></select>}</div>
        <div id="rl">{list.length ? list.map(r => one(r, false)) : <p className="none0">No replies yet. Be the first to answer.</p>}</div></section>
      <section className="reply" id="reply"><h3>Add a reply</h3>
        <textarea id="rin" placeholder="Share your experience, a tip or a question…" aria-label="Your reply" value={text} maxLength={2000} onChange={e => setText(e.target.value)}/>
        <div className="f">{d.paddle ? <><label><input type="checkbox" id="own" checked={own} onChange={e => setOwn(e.target.checked)}/>{` I play the ${d.paddle.short}`}</label>
            <span>Replies from players who own it get a “Plays it” badge.</span></> : <span/>}
          {!me && <input id="rname" className="nm" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" aria-label="Your name" maxLength={40}/>}
          <button type="button" className="btn n" disabled={busy} onClick={async () => { if (await send(text, null)) setText(""); }}>{busy ? "Posting…" : "Post reply"}</button></div>
        {msg ? <p className="cmsg" role="status">{msg}</p> : !me && <p className="cmsg"><a href={signIn}>Sign in</a> to post under your reserved name.</p>}</section>
    </div>
    <aside>
      {d.paddle && <div className="panel side-p">{d.paddle.pic && <img src={d.paddle.pic} alt=""/>}<strong>{d.paddle.name}</strong><Bar p={d.paddle}/>
        <small>{`${d.paddle.pos + d.paddle.mix + d.paddle.neg} player opinions · ${d.paddle.pos} loved · ${d.paddle.mix} mixed · ${d.paddle.neg} not for me`}</small>
        <a className="btn y" href={d.paddle.href}>See the paddle page ›</a></div>}
      {d.more.length > 0 && <div className="panel"><h3>{`More about the ${d.paddle?.short ?? "paddle"}`}</h3><div id="more">{d.more.map(m => <a key={m.href} className="more2" href={m.href}><strong>{m.title}</strong><small>{m.note}</small></a>)}</div>
        {d.moreAll && <a className="seeall" href={d.moreAll.href} style={{ display: "inline-block", marginTop: 8, fontWeight: 700, fontSize: 13.5 }}>{`All ${d.moreAll.n} ${d.paddle?.short ?? ""} posts →`}</a>}</div>}
      {d.similar.length > 0 && <div className="panel"><h3>Similar posts</h3><div id="sim">{d.similar.map(m => <a key={m.href} className="more2" href={m.href}><strong>{m.title}</strong><small>{m.note}</small></a>)}</div></div>}
      <div className="panel rules"><h3>House rules</h3><ul><li>Say your level and what you play</li><li>Tag the paddle you’re talking about</li><li>No brand reps posting as players</li><li>Be kind to beginners</li></ul></div>
    </aside></div>
  </main></div>;
}
