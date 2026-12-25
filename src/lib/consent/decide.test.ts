import { describe, expect, it } from "vitest";
import { resolveConsent } from "./decide";
import { CONSENT_VERSION } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;
const now = new Date("2026-12-18T12:00:00.000Z");
const daysAgo = (days: number) => new Date(now.getTime() - days * DAY_MS).toISOString();

describe("resolveConsent", () => {
  it.todo("GPC on with a granted cookie → ads off, switch locked, no banner");

  it("valid granted cookie → ads on, no banner", () => {
    const stored = { v: CONSENT_VERSION, ads: "granted" as const, at: daysAgo(1) };
    expect(resolveConsent({ stored, gpc: false, now })).toEqual({ adsOn: true, showBanner: false, gpcLocked: false });
  });

  it.todo("valid denied cookie → ads off, no banner");
  it.todo("cookie from an older version → treated as no choice: ads on, banner shown");

  it("cookie older than 365 days → treated as no choice: ads on, banner shown", () => {
    const stored = { v: CONSENT_VERSION, ads: "denied" as const, at: daysAgo(366) };
    expect(resolveConsent({ stored, gpc: false, now })).toEqual({ adsOn: true, showBanner: true, gpcLocked: false });
  });

  it.todo("cookie with an invalid `at` date → treated as no choice: ads on, banner shown");

  it("no cookie and no GPC → opt-out default: ads on, banner shown", () => {
    expect(resolveConsent({ stored: null, gpc: false, now })).toEqual({ adsOn: true, showBanner: true, gpcLocked: false });
  });
});
