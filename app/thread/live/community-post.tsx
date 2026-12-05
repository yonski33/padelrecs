"use client";
// PickleballRecs community post (/discussions/<slug>) in the refreshed look (owner handoff "pickleballrecs-community-handoff",
// 2026-12-02, prototype/post.html): the post in one panel (author row, title, flair, paddle card, the author's vote, body,
// actions), then the replies: "Join the conversation" opens "Replying as <name>", replies nest one level with a thread line,
// a thread can be hidden, and each reply has Reply and Share. Replies post through the live comments route on the post's own
// page (forum-data.ts ForumThread.page). No votes, no prices or shop links (owner 2026-12-02: none inside the forum).
import { CW } from "../../../lib/thread/community-words";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAccount, signInHref } from "./use-account";
import { savedName, saveName } from "./name";
import { memberHref, memberSlug, type ForumKind } from "../../../lib/thread/forum";
import { NAME_MAX } from "../../../lib/thread/display-name";
import { Av, Bar, Flair, MoreMenu, RULES, RepliesPill, Rules, TypePill, copyLink, plural, useToast } from "./community-ui";
import { threadTones } from "../../../lib/thread/avatar";
import { niche } from "../../../lib/niche";
import { v4Site } from "../../../lib/thread/sites";
import { ModPanel, useOwner, type ModDone } from "./community-mod";
import { Editor } from "./editor";
import { Rich } from "./rich";

export type PostReply = { id: string; who: string; level: string | null; ago: string; at: string; body: string; /** the stored text (an "@Name" reply keeps its prefix) */ raw?: string; playsIt: boolean; kids: PostReply[] };
export type PostView = { /** the admin's tools: a community post ("story") or a comment by id; null kind = a written review (admin editor) */
  mod: { kind: "story" | "comment" | null; id: string; title: string; body: string }; page: string; parentId: string | null; /** replies to a reply: a real child (review, story pages) or an "@Name" reply under the post */ childReplies: boolean;
  flair: ForumKind | null; crumbType: { label: string; href: string } | null; title: string; paras: string[]; who: string; level: string | null; ago: string;
  playsIt: boolean; vote: string | null;
  paddle: { name: string; short: string; href: string; pic: string | null; pos: number; mix: number; neg: number; ranks: string[] } | null;
  /** other catalogue products named in the post or its replies */ mentioned: { name: string; href: string; pic: string | null }[];
  replies: PostReply[]; more: { href: string; title: string; note: string }[]; moreAll: { href: string; n: number } | null;
  /** v4 side boxes: the posts with the newest activity, whether one was in the last hour, and questions with no reply yet. */
  active?: { href: string; title: string; who: string; flair: ForumKind | null; hot: boolean; note: string; ago: string }[]; live?: boolean;
  waiting?: { href: string; title: string; who: string; ago: string }[] };
/** The v4 thread (owner handoff "pickleballrecs-discussions-handoff", 2026-12-05, 02 Post.html): the post card with a type pill
 *  and a "···" menu, "N replies" with Newest/Oldest, a one-line reply bar, replies with tree lines for their replies, and the
 *  side's "Active now" and "Waiting for an answer". No likes or thread follows yet (no store for them). */
const V4 = v4Site(niche.id);
// Deeper replies still nest under the one they answer but stop stepping right, so long chains stay readable on a phone.
const DEPTH_CAP = 4;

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
  // Replies nest at any depth (owner 2026-12-05: a reply to a reply sits under that reply, as on Reddit).
  const deep = (r: PostReply): PostReply => ({ ...shown(r), kids: [...r.kids, ...(mineKids[r.id] ?? [])].filter(k => !ov[k.id]?.gone).map(deep) });
  const list = [...d.replies, ...mine].filter(r => !ov[r.id]?.gone).map(deep);
  if (sort === "new") list.reverse();
  const size = (r: PostReply): number => r.kids.reduce((s, k) => s + 1 + size(k), 0);
  const n = list.reduce((s, r) => s + 1 + size(r), 0);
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
      const b = await r.json().catch(() => ({})) as { status?: string; error?: string; comment?: { id?: string } };
      if (r.ok && !me) saveName(name);
      if (r.status === 201 && b.status === "approved") {
        const x: PostReply = { id: b.comment?.id ?? `new-${Date.now()}`, who, level: me?.level ?? null, ago: "just now", at: new Date().toISOString(), body: body.trim(), playsIt: !!d.paddle && own && !to, kids: [] };
        if (to) setMineKids(m => ({ ...m, [to.id]: [...(m[to.id] ?? []), x] })); else { setMine(m => [...m, x]); setSort("new"); }
        toast.show("Reply posted"); return true;
      }
      if (r.ok) { toast.show("Thanks! Your reply shows once it's checked."); return true; }
      setMsg(b.error ?? "Could not post that. Try again?"); return false;
    } catch { setMsg("Could not post that. Try again?"); return false; } finally { setBusy(false); }
  };
  const openForm = () => { setForm(true); document.getElementById("replies")?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => document.getElementById(!me && !name.trim() ? "rn" : "rin")?.focus({ preventScroll: true }), 300); };
  // The feed's "Reply" link lands here as #reply: open the reply box straight away.
  useEffect(() => { if (location.hash === "#reply") openForm(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const postWho = ov.post?.who ?? nm(d.who);
  // One colour per person in this thread, all different for the first twelve (owner 2026-12-06): post author first, then
  // the replies in posting order, so switching Newest / Oldest never repaints anyone.
  const tones = threadTones([postWho, ...(function walk(rs: PostReply[]): string[] { return rs.flatMap(r => [r.who, ...walk(r.kids)]); })(sort === "new" ? [...list].reverse() : list)]);
  const tone = (n: string) => tones.get(n.toLowerCase());
  const share = (hash = "") => copyLink(`${location.pathname}${hash}`, toast.show);
  const head = (r: PostReply, md: boolean, up?: string) => <div className="hd"><Av n={r.who} md={md} not={up} bg={tone(r.who)}/><div className="meta"><b><Who n={r.who}/></b>{r.playsIt && <span className="own">{CW.owns}</span>}
    {r.level && <span className="lvl">{r.level}</span>}<span className="dot">{r.ago}</span></div></div>;
  const inline = (r: PostReply) => open === r.id && <div className="ib">
    <input id="kin" autoFocus value={kid} onChange={e => setKid(e.target.value)} placeholder={`Reply to ${r.who}…`} maxLength={2000}
      onKeyDown={async e => { if (e.key === "Enter" && await send(kid, r)) { setKid(""); setOpen(null); } }}/>
    <button type="button" className="pill sm pri" disabled={busy} onClick={async () => { if (await send(kid, r)) { setKid(""); setOpen(null); } }}>Reply</button></div>;
  const modBtn = (r: PostReply) => owner && !r.id.startsWith("new-") && <button type="button" className="act mod" onClick={() => setMod(mod === r.id ? null : r.id)}>Moderate</button>;
  const modOf = (r: PostReply) => mod === r.id && <ModPanel t={{ kind: "comment", id: r.id, name: r.who, body: r.raw ?? r.body, what: "reply" }}
    onDone={done(r.id, r.who)} onClose={() => setMod(null)} toast={toast.show}/>;
  const toggle = (id: string) => { setOpen(open === id ? null : id); setKid(""); };
  // Each reply answers itself: its Reply button opens the box right under it and the answer nests under it, at any depth.
  const one = (r: PostReply, depth = 0, up: string = postWho): ReactNode => { const shut = !!closed[r.id], kids = r.kids.length > 0, canReply = !r.id.startsWith("new-");
    return <div key={r.id} className="cm" id={`r-${r.id}`}>{head(r, true, up)}
      {!shut && <div className={kids ? "bd hk" : "bd"}><p>{r.body}</p><div className="ca">{canReply && <button type="button" className="act" onClick={() => toggle(r.id)}>Reply</button>}
        <button type="button" className="act" onClick={() => share(`#r-${r.id}`)}>Share</button>{modBtn(r)}
        {kids && <button type="button" className="coll" onClick={() => setClosed(c => ({ ...c, [r.id]: true }))}>⊖ Hide replies</button>}</div>{inline(r)}{modOf(r)}</div>}
      {!shut && kids && <div className={depth >= DEPTH_CAP ? "kids flat" : "kids"}>{r.kids.map(k => one(k, depth + 1, r.who))}</div>}
      {shut && <div style={{ paddingLeft: 40 }}><button type="button" className="coll" onClick={() => setClosed(c => ({ ...c, [r.id]: false }))}>{`⊕ Show ${plural(size(r) + 1, "reply", "replies")}`}</button></div>}
    </div>; };
  if (V4) {
    // Guests reply under a name (remembered on the device); members post as themselves.
    const nameRow = (id?: string) => !me && <div className="ed-who"><span>Commenting as</span>
      <input id={id} value={name} onChange={e => setName(e.target.value)} placeholder="Your name" maxLength={NAME_MAX} aria-label="Your name" autoComplete="nickname"/>
      <small>No account needed · <a href={signIn}>Sign in</a></small></div>;
    const inline4 = (r: PostReply) => open === r.id && <div className="d4-ib"><Editor value={kid} onChange={setKid} placeholder={`Reply to ${r.who}…`} autoFocus compact rows={2}
      top={!name.trim() ? nameRow() : null} onCancel={() => { setOpen(null); setKid(""); }} onSubmit={async () => { if (await send(kid, r)) { setKid(""); setOpen(null); } }} busy={busy} submit="Reply"/></div>;
    const meta = (x: PostReply) => <span className="d4-rm"><b><Who n={x.who}/></b>{x.playsIt && <span className="own">{CW.owns}</span>}{x.level && <span className="lvl">{x.level}</span>}{` · ${x.ago}`}</span>;
    // One reply and, under it, its own replies (any depth; past DEPTH_CAP they stop stepping right). Reply opens the box under this reply.
    const four = (r: PostReply, depth = 0, up: string = postWho): ReactNode => { const shut = !!closed[r.id], kids = r.kids.length > 0, top = depth === 0;
      return <div key={r.id} className={`${top ? "d4-r" : "d4-k"}${kids && !shut ? " open" : ""}`} id={`r-${r.id}`}>
        <div className={top ? "d4-rr" : "d4-kr"}><Av n={r.who} not={up} bg={tone(r.who)}/><div className="d4-rb">{meta(r)}<div className="d4-tx"><Rich text={r.body}/></div>
          <div className="d4-ra">{!r.id.startsWith("new-") && <button type="button" onClick={() => toggle(r.id)}>Reply</button>}
            {kids && <button type="button" className="q" onClick={() => setClosed(c => ({ ...c, [r.id]: !shut }))}>{shut ? `Show ${plural(size(r), "reply", "replies")}` : "Hide replies"}</button>}
            <MoreMenu items={[{ label: "Share", onClick: () => share(`#r-${r.id}`) }, owner && !r.id.startsWith("new-") && { label: "Moderate", onClick: () => setMod(mod === r.id ? null : r.id) }]}/></div>
          {inline4(r)}{modOf(r)}</div></div>
        {kids && !shut && <div className={depth >= DEPTH_CAP ? "d4-kids flat" : "d4-kids"}>{r.kids.map(k => four(k, depth + 1, r.who))}</div>}
      </div>; };
    return <div className="cv"><div className="page pg d4">
      <main>
        <div className="d4-crumbs">{"← "}<a href="/discussions">Discussions</a>{d.crumbType && <>{" / "}<a href={d.crumbType.href}>{d.crumbType.label}</a></>}</div>
        {ov.post?.gone ? <article className="d4-card d4-op"><p style={{ margin: 0 }}>{ov.post.gone === "blocked" ? "Member blocked. Their posts leave the community once the page refreshes." : ov.post.gone === "hidden" ? "Post hidden from the site." : "Post deleted."}{" "}
          <a href="/discussions" style={{ textDecoration: "underline" }}>Back to discussions</a></p></article> : <article className="d4-card d4-op">
          <div className="d4-oph"><Av n={postWho} md bg={tone(postWho)}/><span className="w"><b><Who n={postWho}/>{d.playsIt && <span className="own">{CW.owns}</span>}{d.level && <span className="lvl">{d.level}</span>}</b><span>{d.ago}</span></span>
            <TypePill k={d.flair}/>
            <MoreMenu label="Share, report, moderate" items={[{ label: "Share", onClick: () => share() }, { label: "Report", href: "/contact" },
              owner && (d.mod.kind ? { label: "Moderate", onClick: () => setMod(mod === "post" ? null : "post") } : { label: "Edit review", href: `/funtimes/edit-review?type=player&id=${encodeURIComponent(d.mod.id)}` })]}/></div>
          <h1>{ov.post?.title ?? d.title}</h1>
          {d.paddle && <a className="d4-pad big" href={d.paddle.href}>{d.paddle.pic ? <img src={d.paddle.pic} alt=""/> : <span className="ph0"/>}<span><b>{d.paddle.name}</b>
            <small>{d.paddle.pos + d.paddle.mix + d.paddle.neg > 0 ? `${plural(d.paddle.pos + d.paddle.mix + d.paddle.neg, CW.opinion)} · ${d.paddle.pos} loved` : `See what ${CW.people} say →`}</small></span></a>}
          {d.vote && <div className="voted"><i/>{`${d.who} voted “${d.vote}”`}</div>}
          <div className="d4-body"><Rich text={ov.post?.body ?? d.paras.join("\n")}/></div>
          <div className="d4-acts"><RepliesPill n={n} onClick={openForm} zero="Reply"/></div>
          {mod === "post" && d.mod.kind && <ModPanel t={{ kind: d.mod.kind, id: d.mod.id, name: postWho, ...(d.mod.kind === "story" ? { title: ov.post?.title ?? d.mod.title } : {}),
            body: ov.post?.body ?? d.mod.body, what: "post" }} onDone={done("post", d.who)} onClose={() => setMod(null)} toast={toast.show}/>}
        </article>}
        <section className="d4-card d4-replies" id="replies">
          <div className="d4-rh"><h2>{n ? plural(n, "reply", "replies") : "Replies"}</h2>
            {n > 1 && <div className="d4-seg" role="group" aria-label="Sort replies">{([["new", "Newest"], ["old", "Oldest"]] as const).map(([v, l]) =>
              <button key={v} type="button" aria-pressed={sort === v} onClick={() => setSort(v)}>{l}</button>)}</div>}</div>
          {!form ? <button type="button" className="ed ed-closed" onClick={openForm}>Join the conversation</button> : <>
            <Editor id="rin" value={text} onChange={setText} placeholder="Join the conversation" top={nameRow("rn")} autoFocus
              left={d.paddle && <label className="ed-own"><input type="checkbox" checked={own} onChange={e => setOwn(e.target.checked)}/>{` ${CW.ownsVerb} ${d.paddle.short}`}</label>}
              onCancel={() => { setText(""); setForm(false); setMsg(""); }} onSubmit={async () => { if (await send(text, null)) { setText(""); setForm(false); } }} busy={busy}/>
            {msg && <p className="rmsg err" role="alert">{msg}</p>}</>}
          <div className="d4-rl">{list.map(r => four(r))}</div>
        </section>
      </main>
      <aside><div className="d4-side">
        {(d.active?.length ?? 0) > 0 && <div className="d4-card d4-act"><div className="d4-ch"><h3>Active now</h3>{d.live && <span className="live"><i aria-hidden="true"/>Live</span>}</div>
          {d.active!.map(a => <a key={a.href} href={a.href}><Av n={a.who}/><span><b>{a.title}</b><span className="m"><TypePill k={a.flair}/><span className={a.hot ? "hot" : "r"}>{a.note}</span><span>{`· ${a.ago}`}</span></span></span></a>)}
          <a className="all" href="/discussions">All discussions →</a></div>}
        {(d.waiting?.length ?? 0) > 0 && <div className="d4-card d4-wait"><h3>Waiting for an answer</h3>{d.waiting!.map(u => <div key={u.href}><b>{u.title}</b>
          <span><span>{`${u.who} · ${u.ago}`}</span><a href={`${u.href}#replies`}>Answer</a></span></div>)}</div>}
        {d.paddle && <div className="d4-card d4-about"><h3>{`About this ${CW.item}`}</h3><div className="pimg">{d.paddle.pic && <img src={d.paddle.pic} alt=""/>}<div><b>{d.paddle.name}</b>
          {d.paddle.ranks.length > 0 && <small>{d.paddle.ranks.join(" · ")}</small>}</div></div>
          {d.paddle.pos + d.paddle.mix + d.paddle.neg > 0 && <><Bar p={d.paddle}/>
            <small className="o">{`${plural(d.paddle.pos + d.paddle.mix + d.paddle.neg, CW.opinion)} · ${d.paddle.pos} loved · ${d.paddle.mix} mixed · ${d.paddle.neg} not for me`}</small></>}
          <a className="d4-btn" href={d.paddle.href}>{`See the ${CW.item} page`}</a></div>}
        {d.mentioned.length > 0 && <div className="d4-card d4-mnt"><h3>{`${CW.Items} mentioned`}</h3>{d.mentioned.map(m => <a key={m.href} href={m.href}>
          {m.pic ? <img src={m.pic} alt="" loading="lazy"/> : <span className="ph0"/>}<span><b>{m.name}</b><small>{`View ${CW.item}`}</small></span></a>)}</div>}
        {d.more.length > 0 && <div className="d4-card d4-rel"><h3>{`More about the ${d.paddle?.short ?? CW.item}`}</h3>{d.more.map(m => <a key={m.href} href={m.href}><b>{m.title}</b><small>{m.note}</small></a>)}
          {d.moreAll && <a className="all" href={d.moreAll.href}>{`All ${d.moreAll.n} ${d.paddle?.short ?? ""} posts →`}</a>}</div>}
        <div className="d4-card d4-rules2"><h3>House rules</h3><ol>{RULES.map((r, i) => <li key={r}><b>{i + 1}</b><span>{r}</span></li>)}</ol></div>
      </div></aside>
    </div>{toast.node}</div>;
  }
  return <div className="cv"><div className="page pg">
    <main style={{ paddingTop: 0 }}>
      <div className="crumbs"><a href="/discussions">Discussions</a>{d.crumbType && <>{" › "}<a href={d.crumbType.href}>{d.crumbType.label}</a></>}{d.paddle ? ` › ${d.paddle.name}` : ""}</div>
      {ov.post?.gone ? <article className="panel"><p style={{ margin: 0 }}>{ov.post.gone === "blocked" ? "Member blocked. Their posts leave the community once the page refreshes." : ov.post.gone === "hidden" ? "Post hidden from the site." : "Post deleted."}{" "}
        <a href="/discussions" style={{ textDecoration: "underline" }}>Back to discussions</a></p></article> : <article className="panel">
        <div className="ph"><a className="back" href="/discussions" aria-label="Back to discussions">←</a><div className="meta"><Av n={postWho} md bg={tone(postWho)}/>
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
        <div id="rl" style={n > 1 ? undefined : { marginTop: 8 }}>{list.map(r => one(r))}</div>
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
