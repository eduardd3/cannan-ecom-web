import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

//  Runs in node: window and document are small fakes, enough for gtag.ts.
//  What was sent is read back from window.dataLayer, the queue gtag() pushes
//  to. So these tests check behavior, not how the functions check it.

const PURCHASE_ENV = "NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_SEND_TO";
const BEGIN_ENV = "NEXT_PUBLIC_GOOGLE_ADS_BEGIN_CHECKOUT_SEND_TO";
const PURCHASE_SEND_TO = "AW-TEST/purchase";
const BEGIN_SEND_TO = "AW-TEST/begin";

type FakeWindow = { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void };
let win: FakeWindow;
let appendChild: ReturnType<typeof vi.fn>;

//  gtag.ts remembers in a module variable whether it set up the tag, so each
//  test starts from a fresh copy of the module (a fresh page load).
async function freshGtag() {
  vi.resetModules();
  return import("./gtag");
}

//  The "conversion" events in the queue, as plain arrays. dataLayer holds
//  `arguments` objects; consent/js/config commands are filtered out.
function conversions(): unknown[][] {
  return (win.dataLayer ?? [])
    .map((entry) => Array.from(entry as ArrayLike<unknown>))
    .filter((args) => args[0] === "event" && args[1] === "conversion");
}

beforeEach(() => {
  win = {};
  appendChild = vi.fn();
  vi.stubGlobal("window", win);
  vi.stubGlobal("document", { createElement: () => ({}), head: { appendChild } });
  vi.stubEnv("NEXT_PUBLIC_GOOGLE_TAG_ID", "AW-TEST");
  vi.stubEnv(PURCHASE_ENV, PURCHASE_SEND_TO);
  vi.stubEnv(BEGIN_ENV, BEGIN_SEND_TO);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const purchase = { transactionId: "cs_test_123", valueCents: 1999, currency: "usd" };
const begin = { valueCents: 4500, currency: "usd" };

const commands = () => (win.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>));

describe("loading the tag", () => {
  it("loads once, with ad personalization off before config, then the conversions", async () => {
    const gtag = await freshGtag();

    gtag.trackBeginCheckout(begin);
    gtag.trackPurchase(purchase);

    expect(appendChild).toHaveBeenCalledTimes(1);
    expect(commands()).toEqual([
      ["consent", "default", {
        ad_storage: "granted",
        ad_user_data: "granted",
        ad_personalization: "denied",
        analytics_storage: "denied",
      }],
      ["set", "allow_ad_personalization_signals", false],
      ["js", expect.any(Date)],
      ["config", "AW-TEST"],
      ["event", "conversion", expect.objectContaining({ send_to: BEGIN_SEND_TO })],
      ["event", "conversion", expect.objectContaining({ send_to: PURCHASE_SEND_TO })],
    ]);
  });
});

describe("withdrawConsent", () => {
  it("never loads the tag just to deny it", async () => {
    const gtag = await freshGtag();

    gtag.withdrawConsent();

    expect(win.dataLayer).toBeUndefined();
    expect(appendChild).not.toHaveBeenCalled();
  });

  it("tells a tag that already loaded that everything is denied", async () => {
    const gtag = await freshGtag();
    gtag.trackBeginCheckout(begin);

    gtag.withdrawConsent();

    expect(commands().at(-1)).toEqual(["consent", "update", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "denied",
    }]);
  });
});

describe("trackPurchase", () => {
  it("does nothing when NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_SEND_TO is unset", async () => {
    vi.stubEnv(PURCHASE_ENV, undefined);
    const gtag = await freshGtag();

    gtag.trackPurchase(purchase);

    expect(conversions()).toEqual([]);
    expect(appendChild).not.toHaveBeenCalled();
  });

  it("does nothing, and never loads the tag, when NEXT_PUBLIC_GOOGLE_TAG_ID is unset", async () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_TAG_ID", undefined);
    const gtag = await freshGtag();

    gtag.trackPurchase(purchase);

    expect(win.dataLayer).toBeUndefined();
    expect(win.gtag).toBeUndefined();
    expect(appendChild).not.toHaveBeenCalled();
  });

  it("sends a conversion with send_to, value in dollars, upper-case currency and the transaction id", async () => {
    const gtag = await freshGtag();

    gtag.trackPurchase(purchase);

    expect(conversions()).toEqual([
      ["event", "conversion", { send_to: PURCHASE_SEND_TO, value: 19.99, currency: "USD", transaction_id: "cs_test_123" }],
    ]);
  });

  it("does nothing on the server (no window)", async () => {
    vi.stubGlobal("window", undefined);
    const gtag = await freshGtag();

    expect(() => gtag.trackPurchase(purchase)).not.toThrow();
  });
});

describe("trackBeginCheckout", () => {
  it("does nothing when NEXT_PUBLIC_GOOGLE_ADS_BEGIN_CHECKOUT_SEND_TO is unset", async () => {
    vi.stubEnv(BEGIN_ENV, undefined);
    const gtag = await freshGtag();

    gtag.trackBeginCheckout(begin);

    expect(conversions()).toEqual([]);
    expect(appendChild).not.toHaveBeenCalled();
  });

  it("does nothing, and never loads the tag, when NEXT_PUBLIC_GOOGLE_TAG_ID is unset", async () => {
    vi.stubEnv("NEXT_PUBLIC_GOOGLE_TAG_ID", undefined);
    const gtag = await freshGtag();

    gtag.trackBeginCheckout(begin);

    expect(win.dataLayer).toBeUndefined();
    expect(win.gtag).toBeUndefined();
    expect(appendChild).not.toHaveBeenCalled();
  });

  it("sends a conversion with send_to, value in dollars and upper-case currency, without a transaction id", async () => {
    const gtag = await freshGtag();

    gtag.trackBeginCheckout(begin);

    //  toEqual on the whole object also fails if transaction_id is present.
    expect(conversions()).toEqual([["event", "conversion", { send_to: BEGIN_SEND_TO, value: 45, currency: "USD" }]]);
  });

  it("does nothing on the server (no window)", async () => {
    vi.stubGlobal("window", undefined);
    const gtag = await freshGtag();

    expect(() => gtag.trackBeginCheckout(begin)).not.toThrow();
  });
});
