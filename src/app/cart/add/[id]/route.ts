// app/cart/add/[id]/route.ts
//
// Merchant Center's checkout link: https://www.shopcannan.com/cart/add/{id},
// where {id} is the feed item id, the variant's database id. Google sends
// shoppers here from free listings, and Storebot-Google rechecks it.
//
// A GET that writes to the cart, so nothing on the site may link here: a
// prefetch or our own crawl would add items. Signed-out visitors reach it
// because authorized() in auth.config.ts has no rule for /cart, and robots.ts
// disallows only /adm and /api. Check both still hold if either changes.

import { headers } from "next/headers";
import type { NextRequest } from "next/server";

import { ensureCartLine, findCartLinkVariant, type CartLinkProduct } from "@/lib/cart/cart-target";
import { getCurrentCartOwner } from "@/lib/cart/session";
import { productVariantPath } from "@/lib/catalog/product-detail";
import { isCatalogEnabled, isCheckoutEnabled } from "@/lib/flags";
import { productPath } from "@/lib/products/slug";
import { cartLinkGuestLimiter, checkLimit, clientIp } from "@/lib/rate-limit";

// On every response from this route, HEAD included.
const NO_STORE_HEADERS = {
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex",
} as const;

// ProductVariant.id is a Postgres Int. A bigger id would make Prisma throw
// (a 500), so it's rejected with the other bad ids, before any query.
const MAX_INT = 2_147_483_647;

// A Response, not next/navigation's notFound(): in a route handler that
// becomes a bare 404 and drops these headers.
function notFoundResponse(): Response {
  return new Response(null, { status: 404, headers: NO_STORE_HEADERS });
}

// 303 See Other: the browser follows with a GET whatever the request was.
// A relative Location is valid (RFC 9110) and keeps the visitor on the host
// they came in on.
function redirectTo(path: string): Response {
  return new Response(null, { status: 303, headers: { ...NO_STORE_HEADERS, Location: path } });
}

// Same rule as feedLink, but relative: the variant's URL when the product
// has options, the product's when it doesn't.
function productPage(product: CartLinkProduct, variantId: number): Response {
  return redirectTo(
    product.option1Name === null ? productPath(product.slug) : productVariantPath(product.slug, variantId),
  );
}

// The whole segment must be a positive integer in Int range: "12abc", "12.5"
// and "1e3" are 404s, not variant 12, 12 or 1000.
function parseVariantId(id: string): number | null {
  if (!/^[1-9]\d*$/.test(id)) return null;
  const variantId = Number(id);
  return variantId <= MAX_INT ? variantId : null;
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  // Flag and id checks come first, so a closed catalog or a junk id costs
  // no database query.
  if (!isCatalogEnabled()) return notFoundResponse();

  const variantId = parseVariantId((await params).id);
  if (variantId === null) return notFoundResponse();

  // Unknown variant, or a product that isn't visible.
  const variant = await findCartLinkVariant(variantId);
  if (!variant) return notFoundResponse();

  if (!isCheckoutEnabled()) return productPage(variant.product, variantId);

  // Guests and cookieless visitors only, by IP like the other guest limits.
  // Same for every user agent: Storebot gets what a shopper gets.
  const owner = await getCurrentCartOwner();
  if (owner?.kind !== "user") {
    const limit = await checkLimit(cartLinkGuestLimiter, clientIp(await headers()));
    if (!limit.ok) return productPage(variant.product, variantId);
  }

  const result = await ensureCartLine(owner, variantId);
  if (result.status === "not_found") return notFoundResponse(); // gone since the lookup
  if (result.status === "unavailable") return productPage(result.product, variantId);
  // The guest cookie set inside ensureCartLine lands on this response:
  // Next merges cookies() into whatever a route handler returns.
  return redirectTo("/id/checkout");
}

// Without this export Next answers HEAD by running GET, which would write to
// the cart. A HEAD only asks about the response, so it gets none of GET's
// side effects: 405 and the method it should use.
export async function HEAD(): Promise<Response> {
  return new Response(null, { status: 405, headers: { ...NO_STORE_HEADERS, Allow: "GET" } });
}
