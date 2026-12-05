// Renders a community post or reply with its formatting (lib/thread/rich.ts) as plain React elements: no HTML from the text.
import { blocks, type Inline } from "../../../lib/thread/rich";

const one = (x: Inline, i: number) => {
  if (x.t === "text") return <span key={i}>{x.v}</span>;
  if (x.t === "a") return <a key={i} href={x.href} rel="nofollow ugc noopener" target="_blank"><In xs={x.kids}/></a>;
  const k = <In xs={x.kids}/>; return x.t === "b" ? <strong key={i}>{k}</strong> : x.t === "i" ? <em key={i}>{k}</em> : <s key={i}>{k}</s>;
};
const In = ({ xs }: { xs: Inline[] }) => <>{xs.map(one)}</>;

/** Each block as its own element; old posts (no markers) come out as one paragraph per line, as before. */
export function Rich({ text }: { text: string }) {
  return <>{blocks(text).map((b, i) => {
    if ("lines" in b) return b.t === "q" ? <blockquote key={i} className="rq">{b.lines.map((l, j) => <p key={j}><In xs={l}/></p>)}</blockquote> : <p key={i}><In xs={b.lines[0]!}/></p>;
    const li = b.items.map((l, j) => <li key={j}><In xs={l}/></li>); return b.t === "ul" ? <ul key={i} className="rl">{li}</ul> : <ol key={i} className="rl">{li}</ol>;
  })}</>;
}
