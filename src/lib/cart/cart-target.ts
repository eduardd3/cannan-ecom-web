// lib/cart/cart-target.ts
//
// Which cart a write goes to, and the cookie that goes with it. Shared by the
// addToCart action and the /cart/add/[id] checkout link, so both create guest
// carts the same way. Not a "use server" file: every export from one of those
// becomes a public POST endpoint.
import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { generateGuestToken, hashGuestToken, refreshGuestTokenCookie, setGuestTokenCookie } from "./guest-token";
import type { CartOwner } from "./types";

export type CartTarget = CartOwner | { kind: "new-guest"; token: string };

// Which cart a write goes to. No owner, or a guest whose cart is gone
// (pruned, or a cookie from another environment), gets a fresh token, never a
// cart under the cookie's hash: the server only creates carts for tokens it
// generated itself.
export async function cartTarget(owner: CartOwner | null): Promise<CartTarget> {
  if (owner?.kind === "user") return owner;
  if (owner) {
    const cart = await prisma.cart.findUnique({ where: { guestTokenHash: owner.tokenHash }, select: { id: true } });
    if (cart) return owner;
  }
  return { kind: "new-guest", token: generateGuestToken() };
}

/**
 * The target's cart inside a transaction: found or created, with updatedAt
 * set either way. Pruning (roadmap 4.6) goes by Cart.updatedAt, and a line
 * change writes CartItem, not Cart.
 */
export async function openCart(tx: Prisma.TransactionClient, target: CartTarget) {
  const now = new Date();
  // userId is @unique, so concurrent first adds can't create two user
  // carts. Two cookieless first adds can create two guest carts; the
  // last Set-Cookie wins and pruning removes the other (accepted).
  return target.kind === "user"
    ? tx.cart.upsert({
        where: { userId: target.userId },
        create: { userId: target.userId },
        update: { updatedAt: now },
      })
    : target.kind === "guest"
      ? tx.cart.update({ where: { guestTokenHash: target.tokenHash }, data: { updatedAt: now } })
      : tx.cart.create({ data: { guestTokenHash: hashGuestToken(target.token) } });
}

/**
 * After the commit, so a failed write never hands out a cookie: a new guest
 * gets its cookie, an existing guest a fresh 30 days, a user nothing.
 */
export async function persistGuestCookie(target: CartTarget): Promise<void> {
  if (target.kind === "new-guest") await setGuestTokenCookie(target.token);
  else if (target.kind === "guest") await refreshGuestTokenCookie();
}

// ---------------------------------------------------------------------------
// The checkout link (/cart/add/[id])
// ---------------------------------------------------------------------------

/** What the checkout link needs to build the product page's URL. */
export type CartLinkProduct = { slug: string; option1Name: string | null };

export type CartLinkVariant = {
  product: CartLinkProduct;
  available: boolean; // variant active and in stock
};

/**
 * The variant behind a checkout link, or null when it shouldn't exist
 * publicly: no such variant, or its product isn't visible. Read only.
 *
 * Visible is the visibleProduct rule in lib/catalog/queries.ts (ACTIVE, with
 * an active variant), repeated here rather than imported: that module calls
 * unstable_cache when it loads, which the cart's db tests don't provide.
 */
export async function findCartLinkVariant(variantId: number): Promise<CartLinkVariant | null> {
  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    select: {
      stock: true,
      isActive: true,
      product: {
        select: {
          slug: true,
          option1Name: true,
          status: true,
          variants: { where: { isActive: true }, select: { id: true }, take: 1 },
        },
      },
    },
  });
  if (!variant) return null;
  const { product } = variant;
  if (product.status !== "ACTIVE" || product.variants.length === 0) return null;
  return {
    product: { slug: product.slug, option1Name: product.option1Name },
    available: variant.isActive && variant.stock > 0,
  };
}

export type EnsureCartLineResult =
  | { status: "ok"; product: CartLinkProduct }
  | { status: "unavailable"; product: CartLinkProduct } // variant inactive or out of stock
  | { status: "not_found" }; // no variant, or product not visible

/**
 * Makes sure the owner's cart has this variant with quantity >= 1. Never
 * raises an existing line, so reloads and repeat checks don't stack. Creates
 * the guest cart and its cookie when needed, exactly as the first addToCart
 * does. Expected outcomes are results; a database failure still throws.
 */
export async function ensureCartLine(owner: CartOwner | null, variantId: number): Promise<EnsureCartLineResult> {
  const variant = await findCartLinkVariant(variantId);
  if (!variant) return { status: "not_found" };
  if (!variant.available) return { status: "unavailable", product: variant.product };

  const target = await cartTarget(owner);
  await prisma.$transaction(async (tx) => {
    const cart = await openCart(tx, target);
    // Empty update: an existing line keeps its quantity, whatever it is.
    await tx.cartItem.upsert({
      where: { cartId_variantId: { cartId: cart.id, variantId } },
      create: { cartId: cart.id, variantId, quantity: 1 },
      update: {},
    });
  });
  await persistGuestCookie(target);

  return { status: "ok", product: variant.product };
}
