import { describe, expect, it } from "vitest";
import { resolveConsent } from "./decide";
import { CONSENT_VERSION } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
const now = new Date("2026-12-18T12:00:00.000Z");
const daysAgo = (days: number) => new Date(now.getTime() - days * DAY_MS).toISOString();

describe("resolveConsent", () => {
  it("GPC on with a granted cookie → ads off, switch locked, no banner", () => {
    const stored = { v: CONSENT_VERSION, ads: "granted" as const, at: daysAgo(1) };
    expect(resolveConsent({ stored, gpc: true, now })).toEqual({ adsOn: false, showBanner: false, gpcLocked: true });
  });

  it("valid granted cookie → ads on, no banner", () => {
    const stored = { v: CONSENT_VERSION, ads: "granted" as const, at: daysAgo(1) };
    expect(resolveConsent({ stored, gpc: false, now })).toEqual({ adsOn: true, showBanner: false, gpcLocked: false });
  });

  it("valid denied cookie → ads off, no banner", () => {
    const stored = { v: CONSENT_VERSION, ads: "denied" as const, at: daysAgo(1) };
    expect(resolveConsent({ stored, gpc: false, now })).toEqual({ adsOn: false, showBanner: false, gpcLocked: false });
  });

  it("granted cookie from an older version → treated as no choice: ads off, banner shown", () => {
    const stored = { v: CONSENT_VERSION - 1, ads: "granted" as const, at: daysAgo(1) };
    expect(resolveConsent({ stored, gpc: false, now })).toEqual({ adsOn: false, showBanner: true, gpcLocked: false });
  });

  it("denied cookie from an older version → still stands: ads off, no banner", () => {
    const stored = { v: CONSENT_VERSION - 1, ads: "denied" as const, at: daysAgo(1) };
    expect(resolveConsent({ stored, gpc: false, now })).toEqual({ adsOn: false, showBanner: false, gpcLocked: false });
  });

  it.each(["granted", "denied"] as const)("%s cookie older than 365 days → treated as no choice: ads off, banner shown", (ads) => {
    const stored = { v: CONSENT_VERSION, ads, at: daysAgo(366) };
    expect(resolveConsent({ stored, gpc: false, now })).toEqual({ adsOn: false, showBanner: true, gpcLocked: false });
  });

  it("cookie with an invalid `at` date → treated as no choice: ads off, banner shown", () => {
    const stored = { v: CONSENT_VERSION, ads: "granted" as const, at: "not a date" };
    expect(resolveConsent({ stored, gpc: false, now })).toEqual({ adsOn: false, showBanner: true, gpcLocked: false });
  });

  it("no cookie and no GPC → opt-in default: ads off, banner shown", () => {
    expect(resolveConsent({ stored: null, gpc: false, now })).toEqual({ adsOn: false, showBanner: true, gpcLocked: false });
  });
});
