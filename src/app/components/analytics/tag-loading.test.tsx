import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

//  The real provider, store and gtag.ts together: which pages load Google's
//  script, and when. Nothing is downloaded: added scripts are only recorded.
vi.mock("@/lib/consent/config", () => ({ GOOGLE_TAG_ID: "AW-TEST", consentEnabled: true }));

let scripts: string[];

//  A fresh page load: the store and gtag.ts both keep module variables.
async function openPage({ checkout }: { checkout: boolean }) {
  vi.resetModules();
  const { default: ConsentProvider } = await import("@/app/components/consent/consent-provider");
  const { default: BeginCheckout } = await import("./begin-checkout");
  render(<ConsentProvider>{checkout ? <BeginCheckout valueCents={4500} currency="usd" /> : <p>A product</p>}</ConsentProvider>);
}

const click = (name: string) => act(async () => screen.getByRole("button", { name }).click());

beforeEach(() => {
  scripts = [];
  document.cookie = "cannan_consent=; Max-Age=0; Path=/";
  vi.stubEnv("NEXT_PUBLIC_GOOGLE_TAG_ID", "AW-TEST");
  vi.stubEnv("NEXT_PUBLIC_GOOGLE_ADS_BEGIN_CHECKOUT_SEND_TO", "AW-TEST/begin");
  vi.spyOn(document.head, "appendChild").mockImplementation((node) => {
    scripts.push((node as unknown as HTMLScriptElement).src);
    return node;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("Google's script", () => {
  it("never loads on a product page, even after Accept", async () => {
    await openPage({ checkout: false });
    await click("Accept all");
    expect(scripts).toEqual([]);
  });

  it("waits for a choice at checkout, then loads once after Accept", async () => {
    await openPage({ checkout: true });
    expect(scripts).toEqual([]);

    await click("Accept all");
    expect(scripts).toEqual(["https://www.googletagmanager.com/gtag/js?id=AW-TEST"]);
  });

  it("never loads at checkout after Reject", async () => {
    await openPage({ checkout: true });
    await click("Reject all");
    expect(scripts).toEqual([]);
  });
});
