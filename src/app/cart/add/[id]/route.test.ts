import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { CartOwner } from "@/lib/cart/types";

// The route's decisions only. ensureCartLine and findCartLinkVariant have
// their own db tests (lib/cart/ensure-line.db.test.ts), so here they're fakes.
const fakes = vi.hoisted(() => ({
  catalog: true,
  checkout: true,
  owner: null as CartOwner | null,
  findCartLinkVariant: vi.fn(),
  ensureCartLine: vi.fn(),
  checkLimit: vi.fn(),
}));

vi.mock("@/lib/flags", () => ({
  isCatalogEnabled: () => fakes.catalog,
  isCheckoutEnabled: () => fakes.checkout,
}));
vi.mock("@/lib/cart/cart-target", () => ({
  findCartLinkVariant: fakes.findCartLinkVariant,
  ensureCartLine: fakes.ensureCartLine,
}));
vi.mock("@/lib/cart/session", () => ({
  getCurrentCartOwner: async () => fakes.owner,
}));
vi.mock("@/lib/rate-limit", () => ({
  cartLinkGuestLimiter: { name: "cart-link-guest" },
  checkLimit: fakes.checkLimit,
  clientIp: () => "203.0.113.7",
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers(),
}));

const { GET, HEAD } = await import("./route");

const PLAIN = { slug: "san-jose", option1Name: null };
const WITH_OPTIONS = { slug: "veladora", option1Name: "Color" };
const GUEST: CartOwner = { kind: "guest", tokenHash: "a".repeat(64) };
const USER: CartOwner = { kind: "user", userId: 7 };

async function get(id: string) {
  return GET(new NextRequest(`https://www.shopcannan.com/cart/add/${id}`), { params: Promise.resolve({ id }) });
}

beforeEach(() => {
  vi.clearAllMocks();
  fakes.catalog = true;
  fakes.checkout = true;
  fakes.owner = null;
  fakes.findCartLinkVariant.mockResolvedValue({ product: PLAIN, available: true });
  fakes.ensureCartLine.mockResolvedValue({ status: "ok", product: PLAIN });
  fakes.checkLimit.mockResolvedValue({ ok: true, retryAfterSec: 0 });
});

describe("GET /cart/add/[id]: 404s", () => {
  it("404s when the catalog is off, before any query", async () => {
    fakes.catalog = false;

    expect((await get("12")).status).toBe(404);
    expect(fakes.findCartLinkVariant).not.toHaveBeenCalled();
  });

  it.each(["abc", "0", "-3", "12abc", "12.5", "1e3", "0x1A", "2147483648"])(
    "404s the id %j without querying the database",
    async (id) => {
      expect((await get(id)).status).toBe(404);
      expect(fakes.findCartLinkVariant).not.toHaveBeenCalled();
      expect(fakes.ensureCartLine).not.toHaveBeenCalled();
    },
  );

  it("accepts the largest id Postgres Int can hold", async () => {
    await get("2147483647");

    expect(fakes.findCartLinkVariant).toHaveBeenCalledWith(2147483647);
  });

  it("404s an unknown variant or a product that isn't visible", async () => {
    fakes.findCartLinkVariant.mockResolvedValue(null);

    expect((await get("12")).status).toBe(404);
    expect(fakes.ensureCartLine).not.toHaveBeenCalled();
  });

  it("404s when ensureCartLine finds nothing (the item vanished after the lookup)", async () => {
    fakes.ensureCartLine.mockResolvedValue({ status: "not_found" });

    expect((await get("12")).status).toBe(404);
  });
});

describe("GET /cart/add/[id]: back to the product page", () => {
  it("redirects to the product page when checkout is off, without writing", async () => {
    fakes.checkout = false;

    const response = await get("12");

    expect(response.status).toBe(303);
    expect(response.headers.get("Location")).toBe("/products/san-jose");
    expect(fakes.ensureCartLine).not.toHaveBeenCalled();
  });

  it.each([
    ["a cookieless visitor", null],
    ["a guest", GUEST],
  ])("redirects %s who is rate-limited to the product page, without writing", async (_label, owner) => {
    fakes.owner = owner;
    fakes.checkLimit.mockResolvedValue({ ok: false, retryAfterSec: 60 });

    const response = await get("12");

    expect(fakes.checkLimit).toHaveBeenCalledWith({ name: "cart-link-guest" }, "203.0.113.7");
    expect(response.status).toBe(303);
    expect(response.headers.get("Location")).toBe("/products/san-jose");
    expect(fakes.ensureCartLine).not.toHaveBeenCalled();
  });

  it("doesn't rate-limit a signed-in user", async () => {
    fakes.owner = USER;

    await get("12");

    expect(fakes.checkLimit).not.toHaveBeenCalled();
  });

  it("redirects an inactive or out-of-stock variant to its product page", async () => {
    fakes.ensureCartLine.mockResolvedValue({ status: "unavailable", product: PLAIN });

    const response = await get("12");

    expect(response.status).toBe(303);
    expect(response.headers.get("Location")).toBe("/products/san-jose");
  });

  it("uses the variant URL when the product has options", async () => {
    fakes.findCartLinkVariant.mockResolvedValue({ product: WITH_OPTIONS, available: false });
    fakes.ensureCartLine.mockResolvedValue({ status: "unavailable", product: WITH_OPTIONS });

    const response = await get("12");

    expect(response.headers.get("Location")).toBe("/products/veladora?variant=12");
  });
});

describe("GET /cart/add/[id]: to checkout", () => {
  it.each([
    ["a cookieless visitor", null],
    ["a guest", GUEST],
    ["a signed-in user", USER],
  ])("ensures the line in the cart of %s", async (_label, owner) => {
    fakes.owner = owner;

    await get("12");

    expect(fakes.ensureCartLine).toHaveBeenCalledWith(owner, 12);
  });

  it("303s to /id/checkout when the line is ensured", async () => {
    const response = await get("12");

    expect(response.status).toBe(303);
    expect(response.headers.get("Location")).toBe("/id/checkout");
  });
});

describe("GET /cart/add/[id]: every response", () => {
  const scenarios: [string, () => void, string][] = [
    ["catalog off", () => (fakes.catalog = false), "12"],
    ["bad id", () => {}, "abc"],
    ["unknown id", () => fakes.findCartLinkVariant.mockResolvedValue(null), "12"],
    ["checkout off", () => (fakes.checkout = false), "12"],
    ["rate-limited", () => fakes.checkLimit.mockResolvedValue({ ok: false, retryAfterSec: 60 }), "12"],
    ["unavailable", () => fakes.ensureCartLine.mockResolvedValue({ status: "unavailable", product: PLAIN }), "12"],
    ["ok", () => {}, "12"],
  ];

  it.each(scenarios)("sends no-store and noindex: %s", async (_label, arrange, id) => {
    arrange();

    const response = await get(id);

    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
  });
});

describe("HEAD /cart/add/[id]", () => {
  it("answers 405 with Allow: GET, never running GET's cart write", async () => {
    const response = await HEAD();

    expect(response.status).toBe(405);
    expect(response.headers.get("Allow")).toBe("GET");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(response.headers.get("X-Robots-Tag")).toBe("noindex");
    expect(response.headers.get("Set-Cookie")).toBeNull();
    expect(fakes.ensureCartLine).not.toHaveBeenCalled();
  });
});
