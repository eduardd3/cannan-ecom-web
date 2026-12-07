import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "@/lib/prisma";
import { createUser, createVariant, resetDb } from "../../../test/db";

// The request around ensureCartLine: a cookie jar and the session.
const request = vi.hoisted(() => ({
  jar: new Map<string, string>(),
  userId: null as number | null,
}));

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (request.jar.has(name) ? { name, value: request.jar.get(name) } : undefined),
    has: (name: string) => request.jar.has(name),
    set: (name: string, value: string, options?: { maxAge?: number }) => {
      if (options?.maxAge === 0) request.jar.delete(name);
      else request.jar.set(name, value);
    },
  }),
  headers: async () => new Headers(),
}));
vi.mock("@/lib/auth-actions", () => ({
  auth: async () => (request.userId === null ? null : { user: { id: String(request.userId), email: "u@example.com" } }),
}));

const { ensureCartLine } = await import("./cart-target");
const { GUEST_COOKIE_NAME, generateGuestToken, hashGuestToken } = await import("./guest-token");
const { getCurrentCartOwner } = await import("./session");

const OLD = new Date("2020-01-01T00:00:00Z");
const cookie = () => request.jar.get(GUEST_COOKIE_NAME);

// As the route will call it: the owner comes from this request's cookie or session.
async function ensure(variantId: number) {
  return ensureCartLine(await getCurrentCartOwner(), variantId);
}

/** A guest cart with its cookie in the jar. */
async function guestCart(lines: { variantId: number; quantity: number }[]) {
  const token = generateGuestToken();
  request.jar.set(GUEST_COOKIE_NAME, token);
  return prisma.cart.create({
    data: { guestTokenHash: hashGuestToken(token), items: { create: lines } },
  });
}

async function itemsOf(cartId: number) {
  const items = await prisma.cartItem.findMany({ where: { cartId }, orderBy: { variantId: "asc" } });
  return items.map(({ variantId, quantity }) => ({ variantId, quantity }));
}

async function productOf(variantId: number) {
  const { product } = await prisma.productVariant.findUniqueOrThrow({
    where: { id: variantId },
    select: { product: { select: { slug: true, option1Name: true } } },
  });
  return product;
}

beforeEach(async () => {
  await resetDb();
  request.jar.clear();
  request.userId = null;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("ensureCartLine", () => {
  it("gives a guest with no cart a cart, one line at quantity 1, and a cookie", async () => {
    const variant = await createVariant({ stock: 5 });

    const result = await ensure(variant.id);

    expect(result).toEqual({ status: "ok", product: await productOf(variant.id) });
    const token = cookie();
    expect(token).toHaveLength(43);
    const cart = await prisma.cart.findUniqueOrThrow({ where: { guestTokenHash: hashGuestToken(token!) } });
    expect(await itemsOf(cart.id)).toEqual([{ variantId: variant.id, quantity: 1 }]);
  });

  it("leaves the quantity at 1 on a second call and moves updatedAt", async () => {
    const variant = await createVariant({ stock: 5 });
    await ensure(variant.id);
    const cart = await prisma.cart.findFirstOrThrow();
    await prisma.cart.update({ where: { id: cart.id }, data: { updatedAt: OLD } });

    const result = await ensure(variant.id);

    expect(result.status).toBe("ok");
    expect(await prisma.cart.count()).toBe(1);
    expect(await itemsOf(cart.id)).toEqual([{ variantId: variant.id, quantity: 1 }]);
    const after = await prisma.cart.findUniqueOrThrow({ where: { id: cart.id } });
    expect(after.updatedAt).not.toEqual(OLD);
  });

  it("never lowers or raises an existing line", async () => {
    const variant = await createVariant({ stock: 5 });
    const cart = await guestCart([{ variantId: variant.id, quantity: 3 }]);

    await ensure(variant.id);

    expect(await itemsOf(cart.id)).toEqual([{ variantId: variant.id, quantity: 3 }]);
  });

  it("leaves the cart's other lines alone", async () => {
    const other = await createVariant({ stock: 5 });
    const variant = await createVariant({ stock: 5 });
    const cart = await guestCart([{ variantId: other.id, quantity: 2 }]);

    await ensure(variant.id);

    expect(await itemsOf(cart.id)).toEqual([
      { variantId: other.id, quantity: 2 },
      { variantId: variant.id, quantity: 1 },
    ]);
  });

  it("adds to a signed-in user's cart and ignores a leftover guest cookie", async () => {
    const user = await createUser();
    const variant = await createVariant({ stock: 5 });
    const guest = await guestCart([]);
    const guestToken = cookie();
    request.userId = user.id;

    const result = await ensure(variant.id);

    expect(result.status).toBe("ok");
    const cart = await prisma.cart.findUniqueOrThrow({ where: { userId: user.id } });
    expect(await itemsOf(cart.id)).toEqual([{ variantId: variant.id, quantity: 1 }]);
    expect(await itemsOf(guest.id)).toEqual([]);
    expect(cookie()).toBe(guestToken);
  });

  it("gives a stale cookie (its cart is gone) a fresh cart under a new token", async () => {
    const variant = await createVariant({ stock: 5 });
    const stale = generateGuestToken();
    request.jar.set(GUEST_COOKIE_NAME, stale);

    await ensure(variant.id);

    expect(cookie()).not.toBe(stale);
    expect(await prisma.cart.findUnique({ where: { guestTokenHash: hashGuestToken(stale) } })).toBeNull();
    const cart = await prisma.cart.findUniqueOrThrow({ where: { guestTokenHash: hashGuestToken(cookie()!) } });
    expect(await itemsOf(cart.id)).toEqual([{ variantId: variant.id, quantity: 1 }]);
  });
});

describe("ensureCartLine when the item can't be added", () => {
  async function expectNothingWritten() {
    expect(await prisma.cart.count()).toBe(0);
    expect(await prisma.cartItem.count()).toBe(0);
    expect(cookie()).toBeUndefined();
  }

  it("returns unavailable for an inactive variant of a visible product", async () => {
    const variant = await createVariant({ stock: 5 });
    // Two variants need an option; the second, active one keeps the product visible.
    await prisma.product.update({ where: { id: variant.productId }, data: { option1Name: "Color" } });
    await prisma.productVariant.update({ where: { id: variant.id }, data: { option1Value: "Roja", isActive: false } });
    await prisma.productVariant.create({
      data: { productId: variant.productId, sku: "SKU-OTHER", priceCents: 1500, stock: 0, option1Value: "Blanca" },
    });

    const result = await ensure(variant.id);

    expect(result).toEqual({ status: "unavailable", product: await productOf(variant.id) });
    // option1Name comes through, so the route can pick the variant URL.
    expect(result.status === "unavailable" && result.product.option1Name).toBe("Color");
    await expectNothingWritten();
  });

  it("returns unavailable for an out-of-stock variant", async () => {
    const variant = await createVariant({ stock: 0 });

    expect(await ensure(variant.id)).toEqual({ status: "unavailable", product: await productOf(variant.id) });
    await expectNothingWritten();
  });

  it("returns not_found for a product that isn't ACTIVE", async () => {
    const variant = await createVariant({ stock: 5 });
    await prisma.product.update({ where: { id: variant.productId }, data: { status: "DRAFT" } });

    expect(await ensure(variant.id)).toEqual({ status: "not_found" });
    await expectNothingWritten();
  });

  it("returns not_found for an ACTIVE product with no active variant", async () => {
    const variant = await createVariant({ stock: 5 });
    await prisma.productVariant.update({ where: { id: variant.id }, data: { isActive: false } });

    expect(await ensure(variant.id)).toEqual({ status: "not_found" });
    await expectNothingWritten();
  });

  it("returns not_found for an unknown id", async () => {
    expect(await ensure(999_999)).toEqual({ status: "not_found" });
    await expectNothingWritten();
  });
});
