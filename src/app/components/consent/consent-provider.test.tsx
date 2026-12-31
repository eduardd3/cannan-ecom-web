import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ConsentDecision } from "@/lib/consent/types";

//  The feature is on, and the real tag never loads.
vi.mock("@/lib/consent/config", () => ({ GOOGLE_TAG_ID: "AW-TEST", consentEnabled: true }));
vi.mock("@/lib/consent/gtag", () => ({ withdrawConsent: vi.fn() }));

//  The store keeps its decision in a module variable for the whole page
//  load, so each test imports a fresh copy of the provider (and the store
//  behind it). React itself stays shared with Testing Library.
async function freshProvider() {
  vi.resetModules();
  return import("./consent-provider");
}

//  Records every value the hook returns, render by render.
function renderProbe(
  mod: Awaited<ReturnType<typeof freshProvider>>,
  { withProvider = true } = {},
) {
  const seen: (ConsentDecision | null)[] = [];
  function Probe() {
    seen.push(mod.useConsentDecision());
    return null;
  }
  const Provider = mod.default;
  render(withProvider ? <Provider><Probe /></Provider> : <Probe />);
  return seen;
}

beforeEach(() => {
  document.cookie = "cannan_consent=; Max-Age=0; Path=/";
});

const click = (name: string) => act(async () => screen.getByRole("button", { name }).click());

describe("cookie notice", () => {
  it("links to the Privacy Policy", async () => {
    renderProbe(await freshProvider());

    expect(screen.getByRole("link", { name: "Privacy Policy" }).getAttribute("href")).toBe("/privacy");
  });
});

describe("preferences panel", () => {
  it("starts with Advertising off until the visitor accepts", async () => {
    renderProbe(await freshProvider());

    await click("Manage preferences");

    expect(screen.getByRole("switch", { name: "Advertising" }).getAttribute("aria-checked")).toBe("false");
  });

  it("turns ads on when the visitor switches Advertising on and saves", async () => {
    const seen = renderProbe(await freshProvider());

    await click("Manage preferences");
    await act(async () => screen.getByRole("switch", { name: "Advertising" }).click());
    await click("Save preferences");

    expect(seen.at(-1)).toEqual({ adsOn: true, showBanner: false, gpcLocked: false });
  });
});

describe("useConsentDecision", () => {
  it("is null until the provider decides, then the decision", async () => {
    const seen = renderProbe(await freshProvider());

    expect(seen[0]).toBeNull();
    //  No stored choice and no GPC: ads off, banner shown.
    expect(seen.at(-1)).toEqual({ adsOn: false, showBanner: true, gpcLocked: false });
  });

  it("updates after Reject", async () => {
    const seen = renderProbe(await freshProvider());

    await act(async () => screen.getByRole("button", { name: "Reject all" }).click());

    expect(seen.at(-1)).toEqual({ adsOn: false, showBanner: false, gpcLocked: false });
  });

  it("updates after Accept", async () => {
    const seen = renderProbe(await freshProvider());

    await act(async () => screen.getByRole("button", { name: "Accept all" }).click());

    expect(seen.at(-1)).toEqual({ adsOn: true, showBanner: false, gpcLocked: false });
  });

  it("is null outside the provider (feature off)", async () => {
    const seen = renderProbe(await freshProvider(), { withProvider: false });

    expect(seen.every((value) => value === null)).toBe(true);
  });
});
