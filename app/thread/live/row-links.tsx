// A list row's right-column links under the opinions bar: "See reviews ›" and, when the row has one, its price link
// ("from $X · check price ↗", or the ranking lists' plain Amazon link). The creators home rows and the ranking rows both use
// it; the data comes from app/thread/row-links.ts with the page, so nothing is fetched per row.
import { th } from "../../../lib/thread/look";
import type { RowExtra } from "../../../lib/thread/creator-home";

/** `label`: the first link's words ("See reviews ›"; the PickleballRecs home says "Paddle page ›", owner 2026-12-03).
 *  `price: false` drops the price link (the PickleballRecs community home, owner 2026-12-03: less affiliate on the list).
 *  `go: false` drops the first link (the PickleballRecs ranking rows, owner 2026-12-03: the name already links to the page). */
export function RowLinks({ href, x, label = "See reviews ›", price = true, go = true }: { href: string; x?: Pick<RowExtra, "href" | "price"> | undefined; label?: string; price?: boolean; go?: boolean }) {
  return <span className="tch-links">{go && <a className="tch-go" href={th(x?.href ?? href)}>{label}</a>}
    {price && x?.price && <a className="tch-price" href={x.price.url} target="_blank" rel={x.price.rel}>{x.price.label}</a>}</span>;
}
