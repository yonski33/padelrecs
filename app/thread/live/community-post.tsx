"use client";
// PickleballRecs community post (/discussions/<slug>) in the refreshed look (owner handoff "pickleballrecs-community-handoff",
// 2026-12-02, prototype/post.html): the post in one panel (author row, title, flair, paddle card, the author's vote, body,
// actions), then the replies: "Join the conversation" opens "Replying as <name>", replies nest one level with a thread line,
// a thread can be hidden, and each reply has Reply and Share. Replies post through the live comments route on the post's own
// page (forum-data.ts ForumThread.page). No votes, no prices or shop links (owner 2026-12-02: none inside the forum).
import { CW } from "../../../lib/thread/community-words";
import { useEffect, useRef, useState } from "react";
import { useAccount, signInHref } from "./use-account";
import { savedName, saveName } from "./name";
import { memberHref, memberSlug, type ForumKind } from "../../../lib/thread/forum";
import { NAME_MAX } from "../../../lib/thread/display-name";
import { Av, Bar, Flair, Rules, copyLink, plural, useToast } from "./community-ui";
import { ModPanel, useOwner, type ModDone } from "./community-mod";

export type PostReply = { id: string; who: string; level: string | null; ago: string; at: string; body: string; /** the stored text (an "@Name" reply keeps its prefix) */ raw?: string; playsIt: boolean; kids: PostReply[] };
export type PostView = { /** the admin's tools: a community post ("story") or a comment by id; null kind = a written review (admin editor) */
  mod: { kind: "story" | "comment" | null; id: string; title: string; body: string }; page: string; parentId: string | null; /** replies to a reply: a real child (review, story pages) or an "@Name" reply under the post */ childReplies: boolean;
  flair: ForumKind | null; crumbType: { label: string; href: string } | null; title: string; paras: string[]; who: string; level: string | null; ago: string;
  playsIt: boolean; vote: string | null;
  paddle: { name: string; short: string; href: string; pic: string | null; pos: number; mix: number; neg: number; ranks: string[] } | null;
  /** other catalogue products named in the post or its replies */ mentioned: { name: string; href: string; pic: string | null }[];
  replies: PostReply[]; more: { href: string; title: string; note: string }[]; moreAll: { href: string; n: number } | null };

/** profiles: the member slugs with a profile page (community posters); other names show without a link. */
export function CommunityPost({ d, profiles = [] }: { d: PostView; profiles?: string[] }) {
  const Who = ({ n }: { n: string }) => profiles.includes(memberSlug(n)) ? <a className="nm" href={memberHref(n)}>{n}</a> : <>{n}</>;
  const me = useAccount(), token = useRef(""), toast = useToast();
  const [sort, setSort] = useState<"old" | "new">("new"), [open, setOpen] = useState<string | null>(null), [form, setForm] = useState(false), [closed, setClosed] = useState<Record<string, boolean>>({});
  const [text, setText] = useState(""), [kid, setKid] = useState(""), [own, setOwn] = useState(false), [name, setName] = useState(""), [msg, setMsg] = useState(""), [busy, setBusy] = useState(false);
  const [mine, setMine] = useState<PostReply[]>([]), [mineKids, setMineKids] = useState<Record<string, PostReply[]>>({});
  // The owner's moderation (community-mod.tsx): which item's panel is open ("post" or a reply id), and the changes made here.
  const owner = useOwner(), [mod, setMod] = useState<string | null>(null);
  const [ov, setOv] = useState<Record<string, { who?: string; body?: string; title?: string; gone?: string }>>({}), [names, setNames] = useState<Record<string, string>>({});
  useEffect(() => { if (owner && location.hash === "#mod") setMod("post"); }, [owner]);
  const nm = (n: string) => names[n] ?? n;
  const done = (id: string, was: string) => (x: ModDone) => { setMod(null);
    if (x.result === "deleted" || x.result === "hidden") { setOv(o => ({ ...o, [id]: { ...o[id], gone: x.result } })); return; }
    if (x.result === "blocked") { setOv(o => ({ ...o, [id]: { ...o[id], gone: "blocked" } })); return; }
    if (x.renamed === "account") setNames(m => ({ ...m, [was]: x.name }));
    setOv(o => ({ ...o, [id]: { ...o[id], who: x.renamed === "post" ? x.name : o[id]?.who, body: x.body, title: x.title ?? o[id]?.title } })); };
  // The sign-in link reads the address, so it is filled in after load (the server's HTML has no address to read).
  const [signIn, setSignIn] = useState("/account"); useEffect(() => { setSignIn(signInHref("#replies")); setName(savedName()); }, []);
  useEffect(() => { fetch(`/api/comments?page=${encodeURIComponent(d.page)}&token=1`, { cache: "no-store" }).then(r => r.ok ? r.json() : null)
    .then((b: { token?: string } | null) => { token.current = b?.token ?? ""; }).catch(() => {}); }, [d.page]);
  const shown = (r: PostReply): PostReply => ({ ...r, who: ov[r.id]?.who ?? nm(r.who), body: ov[r.id]?.body ?? r.body, raw: ov[r.id]?.body ?? r.raw });
  const list = [...d.replies, ...mine].filter(r => !ov[r.id]?.gone).map(r => ({ ...shown(r), kids: [...r.kids, ...(mineKids[r.id] ?? [])].filter(k => !ov[k.id]?.gone).map(shown) }));
  if (sort === "new") list.reverse();
  const n = list.reduce((s, r) => s + 1 + r.kids.length, 0);
  const who = me?.name ?? name.trim();
  const send = async (body: string, to: PostReply | null) => {
    if (busy) return false;
    if (!me && !name.trim()) { setForm(true); setTimeout(() => document.getElementById("rn")?.focus(), 0); toast.show("Add your name first"); return false; }
    if (body.trim().length < 2) { toast.show("Write a reply first"); return false; }
    setBusy(true); setMsg("");
    const text2 = to && !d.childReplies ? `@${to.who.replace(/\s+/g, "")} ${body.trim()}` : body.trim();
    try {
      const r = await fetch("/api/comments", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ page: d.page,
        parentId: to && d.childReplies ? to.id : d.parentId, alias: who, body: text2, playsIt: !!d.paddle && own && !to, formToken: token.current, website: "" }) });
      const b = await r.json().catch(() => ({})) as { status?: string; error?: string };
      if (r.ok && !me) saveName(name);
      if (r.status === 201 && b.status === "approved") {
        const x: PostReply = { id: `new-${Date.now()}`, who, level: me?.level ?? null, ago: "just now", at: new Date().toISOString(), body: body.trim(), playsIt: !!d.paddle && own && !to, kids: [] };
        if (to) setMineKids(m => ({ ...m, [to.id]: [...(m[to.id] ?? []), x] })); else { setMine(m => [...m, x]); setSort("new"); }
        toast.show("Reply posted"); return true;
      }
      if (r.ok) { toast.show("Thanks! Your reply shows once it's checked."); return true; }
      setMsg(b.error ?? "Could not post that. Try again?"); return false;
    } catch { setMsg("Could not post that. Try again?"); return false; } finally { setBusy(false); }
  };
  const openForm = () => { setForm(true); document.getElementById("replies")?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => document.getElementById(!me && !name.trim() ? "rn" : "rin")?.focus({ preventScroll: true }), 300); };
  const postWho = ov.post?.who ?? nm(d.who);
  const share = (hash = "") => copyLink(`${location.pathname}${hash}`, toast.show);
  const head = (r: PostReply, md: boolean) => <div className="hd"><Av n={r.who} md={md}/><div className="meta"><b><Who n={r.who}/></b>{r.playsIt && <span className="own">{CW.owns}</span>}
    {r.level && <span className="lvl">{r.level}</span>}<span className="dot">{r.ago}</span></div></div>;
  const inline = (r: PostReply) => open === r.id && <div className="ib">
    <input id="kin" autoFocus value={kid} onChange={e => setKid(e.target.value)} placeholder={`Reply to ${r.who}…`} maxLength={2000}
      onKeyDown={async e => { if (e.key === "Enter" && await send(kid, r)) { setKid(""); setOpen(null); } }}/>
    <button type="button" className="pill sm pri" disabled={busy} onClick={async () => { if (await send(kid, r)) { setKid(""); setOpen(null); } }}>Reply</button></div>;
  const modBtn = (r: PostReply) => owner && !r.id.startsWith("new-") && <button type="button" className="act mod" onClick={() => setMod(mod === r.id ? null : r.id)}>Moderate</button>;
  const modOf = (r: PostReply) => mod === r.id && <ModPanel t={{ kind: "comment", id: r.id, name: r.who, body: r.raw ?? r.body, what: "reply" }}
    onDone={done(r.id, r.who)} onClose={() => setMod(null)} toast={toast.show}/>;
  const toggle = (id: string) => { setOpen(open === id ? null : id); setKid(""); };
  const one = (r: PostReply) => { const shut = !!closed[r.id];
    return <div key={r.id} className="cm" id={`r-${r.id}`}>{r.kids.length > 0 && !shut && <span className="tline"/>}{head(r, true)}
      {!shut && <div className="bd"><p>{r.body}</p><div className="ca"><button type="button" className="act" onClick={() => toggle(r.id)}>Reply</button>
        <button type="button" className="act" onClick={() => share(`#r-${r.id}`)}>Share</button>{modBtn(r)}
        {r.kids.length > 0 && <button type="button" className="coll" onClick={() => setClosed(c => ({ ...c, [r.id]: true }))}>⊖ Hide replies</button>}</div>{inline(r)}{modOf(r)}</div>}
      {!shut && r.kids.length > 0 && <div className="kids">{r.kids.map(k => <div key={k.id} className="cm" id={`r-${k.id}`}>{head(k, true)}
        <div className="bd"><p>{k.body}</p><div className="ca"><button type="button" className="act" onClick={() => toggle(r.id)}>Reply</button>{modBtn(k)}</div>{modOf(k)}</div></div>)}</div>}
      {shut && <div style={{ paddingLeft: 40 }}><button type="button" className="coll" onClick={() => setClosed(c => ({ ...c, [r.id]: false }))}>{`⊕ Show ${plural(r.kids.length + 1, "reply", "replies")}`}</button></div>}
    </div>; };
  return <div className="cv"><div className="page pg">
    <main style={{ paddingTop: 0 }}>
      <div className="crumbs"><a href="/discussions">Discussions</a>{d.crumbType && <>{" › "}<a href={d.crumbType.href}>{d.crumbType.label}</a></>}{d.paddle ? ` › ${d.paddle.name}` : ""}</div>
      {ov.post?.gone ? <article className="panel"><p style={{ margin: 0 }}>{ov.post.gone === "blocked" ? "Member blocked. Their posts leave the community once the page refreshes." : ov.post.gone === "hidden" ? "Post hidden from the site." : "Post deleted."}{" "}
        <a href="/discussions" style={{ textDecoration: "underline" }}>Back to discussions</a></p></article> : <article className="panel">
        <div className="ph"><a className="back" href="/discussions" aria-label="Back to discussions">←</a><div className="meta"><Av n={postWho} md/>
          <span><b><Who n={postWho}/></b> {d.playsIt && <span className="own">{CW.owns}</span>} {d.level && <span className="lvl">{d.level}</span>}<br/>
            <span>{d.ago} in <a href="/discussions" style={{ color: "var(--ink)", fontWeight: 600 }}>Discussions</a></span></span></div></div>
        <h1 className="pt">{ov.post?.title ?? d.title}</h1>
        {d.flair && <div className="tags" style={{ marginBottom: 12 }}><Flair k={d.flair}/></div>}
        {d.paddle && <a className="pcard pin" href={d.paddle.href}>{d.paddle.pic ? <img src={d.paddle.pic} alt=""/> : <span/>}<span><b>{d.paddle.name}</b>
          {d.paddle.pos + d.paddle.mix + d.paddle.neg > 0 && <><Bar p={d.paddle}/><small>{`${plural(d.paddle.pos + d.paddle.mix + d.paddle.neg, CW.opinion)} · ${d.paddle.pos} loved`}</small></>}</span>
          <em>{`See the ${CW.item} ›`}</em></a>}
        {d.vote && <div className="voted"><i/>{`${d.who} voted “${d.vote}”`}</div>}
        <div className="body">{(ov.post?.body != null ? ov.post.body.split(/\n{2,}|\r?\n/).filter(Boolean) : d.paras).map((p, i) => <p key={i}>{p}</p>)}</div>
        <div className="pacts"><button type="button" className="act" onClick={openForm}>{`${n ? plural(n, "reply", "replies") : "Reply"}`}</button>
          <button type="button" className="act" onClick={() => share()}>Share</button><a className="act" href="/contact">Report</a>
          {owner && (d.mod.kind ? <button type="button" className="act mod" onClick={() => setMod(mod === "post" ? null : "post")}>Moderate</button>
            : <a className="act mod" href={`/funtimes/edit-review?type=player&id=${encodeURIComponent(d.mod.id)}`}>Edit review</a>)}</div>
        {mod === "post" && d.mod.kind && <ModPanel t={{ kind: d.mod.kind, id: d.mod.id, name: postWho, ...(d.mod.kind === "story" ? { title: ov.post?.title ?? d.mod.title } : {}),
          body: ov.post?.body ?? d.mod.body, what: "post" }} onDone={done("post", d.who)} onClose={() => setMod(null)} toast={toast.show}/>}
      </article>}
      <section className="panel" id="replies"><h2 className="sh">Replies</h2>
        {!form ? <div className="reply" role="button" tabIndex={0} onClick={openForm} onFocus={openForm}>Join the conversation</div> : <div className="rform">
          <div className="who"><span>Replying as</span>{me ? <b style={{ color: "var(--ink)" }}>{me.name}</b> : <><input id="rn" value={name} onChange={e => setName(e.target.value)} placeholder="Your name" maxLength={NAME_MAX} aria-label="Your name" autoComplete="nickname"/>
            <small>No account needed · <a href={signIn}>Sign in</a></small></>}</div>
          <textarea id="rin" placeholder="Share your experience, a tip or a question…" aria-label="Your reply" value={text} maxLength={2000} onChange={e => setText(e.target.value)}/>
          <div className="row">{d.paddle ? <label className="own2"><input type="checkbox" checked={own} onChange={e => setOwn(e.target.checked)}/>{` ${CW.ownsVerb} ${d.paddle.short}`}</label> : <span className="grow"/>}
            <button type="button" className="pill sm" onClick={() => { setText(""); setForm(false); setMsg(""); }}>Cancel</button>
            <button type="button" className="pill sm pri" disabled={busy} onClick={async () => { if (await send(text, null)) { setText(""); setForm(false); } }}>{busy ? "Posting…" : "Reply"}</button></div>
          {msg && <p className="rmsg err" role="alert">{msg}</p>}</div>}
        {n > 1 && <div className="sorter">Sort by: <select aria-label="Sort replies" value={sort} onChange={e => setSort(e.target.value as "old" | "new")}><option value="new">Newest</option><option value="old">Oldest</option></select></div>}
        <div id="rl" style={n > 1 ? undefined : { marginTop: 8 }}>{list.map(one)}</div>
      </section>
    </main>
    <aside><div className="side">
      {d.paddle && <div className="card"><h3>{`About this ${CW.item}`}</h3><div className="pimg">{d.paddle.pic && <img src={d.paddle.pic} alt=""/>}<div><b>{d.paddle.name}</b>
        {d.paddle.ranks.length > 0 && <small>{d.paddle.ranks.join(" · ")}</small>}</div></div>
        {d.paddle.pos + d.paddle.mix + d.paddle.neg > 0 && <><Bar p={d.paddle}/>
          <small className="o">{`${plural(d.paddle.pos + d.paddle.mix + d.paddle.neg, CW.opinion)} · ${d.paddle.pos} loved · ${d.paddle.mix} mixed · ${d.paddle.neg} not for me`}</small></>}
        <a className="pill br" href={d.paddle.href} style={{ width: "100%", justifyContent: "center", marginTop: 4 }}>{`See the ${CW.item} page`}</a></div>}
      {d.mentioned.length > 0 && <div className="card mnt"><h3>{`${CW.Items} mentioned`}</h3>{d.mentioned.map(m => <a key={m.href} className="lnk" href={m.href}>
        {m.pic ? <img src={m.pic} alt="" loading="lazy"/> : <span className="ph0"/>}<span>{m.name}<br/><small>{`View ${CW.item}`}</small></span></a>)}</div>}
      {d.more.length > 0 && <div className="card rel"><h3>{`More about the ${d.paddle?.short ?? CW.item}`}</h3>{d.more.map(m => <a key={m.href} href={m.href}><b>{m.title}</b><small>{m.note}</small></a>)}
        {d.moreAll && <a className="all" href={d.moreAll.href}>{`All ${d.moreAll.n} ${d.paddle?.short ?? ""} posts →`}</a>}</div>}
      <Rules/>
    </div></aside>
  </div>{toast.node}</div>;
}
