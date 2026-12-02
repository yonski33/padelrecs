// A list row's right-column links under the opinions bar: "See reviews ›" and, when the row has one, its price link
// ("from $X · check price ↗", or the ranking lists' plain Amazon link). The creators home rows and the ranking rows both use
// it; the data comes from app/thread/row-links.ts with the page, so nothing is fetched per row.
import { th } from "../../../lib/thread/look";
import type { RowExtra } from "../../../lib/thread/creator-home";

/** `label`: the first link's words ("See reviews ›"; the PickleballRecs home says "Paddle page ›", owner 2026-12-03). */
export function RowLinks({ href, x, label = "See reviews ›" }: { href: string; x?: Pick<RowExtra, "href" | "price"> | undefined; label?: string }) {
  return <span className="tch-links"><a className="tch-go" href={th(x?.href ?? href)}>{label}</a>
    {x?.price && <a className="tch-price" href={x.price.url} target="_blank" rel={x.price.rel}>{x.price.label}</a>}</span>;
}
