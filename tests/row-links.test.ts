// Ranking rows' links (owner 2026-11-27, Amazon first since 2026-12-03): a row with a saved Amazon item gets a plain Amazon
// link with no price; a row without one keeps its shop's price link; nothing without the associate tag.
import { test } from "node:test";
import assert from "node:assert/strict";
import { withAmazonFallback, AMAZON_FALLBACK_LABEL } from "../app/thread/row-links";

const x = (price: { label: string; url: string; rel: string } | null) => ({ pill: null, href: "/p", reviews: 0, price });
test("Amazon link on rows with a saved item, only with a tag", () => {
  const priced = { label: "from $99 · check price ↗", url: "https://shop.example/p", rel: "nofollow noopener" };
  const out = withAmazonFallback({ a: x(priced), b: x(null), c: x(null) }, { b: "B0BBB" }, "tag-20");
  assert.deepEqual(out.a!.price, priced);
  assert.equal(out.b!.price!.label, AMAZON_FALLBACK_LABEL);
  assert.ok(out.b!.price!.url.includes("B0BBB") && out.b!.price!.url.includes("tag-20"));
  assert.ok(!/\$/.test(out.b!.price!.label));
  assert.equal(out.c!.price, null);
  assert.equal(withAmazonFallback({ b: x(null) }, { b: "B0BBB" }, null).b!.price, null);
});

// Amazon first on every list row (owner 2026-12-03: a ranking row linked to a $74 shop while Amazon had the product).
import { amazonOffer, rowExtras, type HomePaddle } from "../lib/thread/creator-home";
test("a saved Amazon item replaces another shop's link; an Amazon link stays", () => {
  const shop = { label: "from $74 · check price ↗", url: "https://shop.example/p", rel: "nofollow noopener" };
  const amz = { label: "$9 · check price on Amazon ↗", url: "https://www.amazon.com/dp/B0X?tag=t-20", rel: "sponsored nofollow noopener", amazon: true };
  const out = withAmazonFallback({ a: x(shop), b: x(amz) }, { a: "B0AAA", b: "B0BBB" }, "tag-20");
  assert.ok(out.a!.price!.url.includes("B0AAA") && out.a!.price!.label === AMAZON_FALLBACK_LABEL);
  assert.deepEqual(out.b!.price, amz);
});
test("rows lead with the Amazon offer, priced only when fresh and the same size", () => {
  const now = Date.parse("2026-12-03T12:00:00Z"), at = "2026-12-03T08:00:00Z", old = "2026-12-01T08:00:00Z";
  const o = (shop: string, price: number, title: string | null, checkedAt = at) => ({ shop, url: `https://${shop.toLowerCase()}.test`, price, inStock: true, edition: null, affiliate: shop === "Amazon", checkedAt, title });
  assert.equal(amazonOffer([o("Ulta", 9, "100 ml"), o("Amazon", 9, "3.38 fl oz")], now)!.priced, true);
  assert.equal(amazonOffer([o("Ulta", 9, "100 ml"), o("Amazon", 13.5, "8.1 Fl Oz")], now)!.priced, false, "other size");
  assert.equal(amazonOffer([o("Ulta", 9, "100 ml"), o("Amazon", 9, "100 ml", old)], now)!.priced, false, "over a day old");
  assert.equal(amazonOffer([o("Ulta", 9, null)], now), null);
  const hp = (amazon: HomePaddle["amazon"]): HomePaddle => ({ pos: 0, mix: 0, neg: 0, reviews: 0, praise: null, high: {} as HomePaddle["high"],
    price: { usd: 74, shop: "Ulta", url: "https://ulta.test", affiliate: false }, amazon });
  const ex = rowExtras([{ id: "1", slug: "a", href: "/a" }, { id: "2", slug: "b", href: "/b" }, { id: "3", slug: "c", href: "/c" }],
    { a: hp({ usd: 80, url: "https://amazon.test/a" }), b: hp({ usd: null, url: "https://amazon.test/b" }), c: hp(null) }, {}, (_s, h) => h);
  assert.equal(ex["1"]!.price!.url, "https://amazon.test/a"); assert.equal(ex["1"]!.price!.label, "$80 · check price on Amazon ↗");
  assert.equal(ex["2"]!.price!.label, AMAZON_FALLBACK_LABEL);
  assert.equal(ex["3"]!.price!.url, "https://ulta.test");
});
