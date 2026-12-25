//  Client-only: reads and writes the visitor's stored consent choice in a
//  first-party cookie. Only the raw read and write live here. Whether a stored
//  choice is still valid (version, age) is resolveConsent's job (decide.ts).
//
//  Not HttpOnly on purpose: the banner decides on the client, after mount, so
//  the root layout never has to read cookies() and pages stay static.

import { CONSENT_COOKIE, CONSENT_MAX_AGE_DAYS, CONSENT_VERSION, type AdsChoice, type StoredConsent } from "./types";

const MAX_AGE_SECONDS = CONSENT_MAX_AGE_DAYS * 24 * 60 * 60;

//  The raw (still URL-encoded) value of our cookie, or null. document.cookie
//  is one "a=1; b=2" string of every cookie the page can see.
function rawCookieValue(): string | null {
  const prefix = `${CONSENT_COOKIE}=`;
  for (const part of document.cookie.split(";")) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) return trimmed.slice(prefix.length);
  }
  return null;
}

//  Anything other than exactly { v: number, ads: "granted" | "denied", at: string }
//  is treated as no choice. The cookie is client-writable, so it's untrusted
//  input: a hand-edited or truncated value must not throw or turn ads on.
export function readStoredConsent(): StoredConsent | null {
  if (typeof document === "undefined") return null;

  const raw = rawCookieValue();
  if (raw === null) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(decodeURIComponent(raw));
  } catch {
    return null; // malformed JSON or a bad %-escape
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;
  const keys = Object.keys(parsed);
  if (keys.length !== 3) return null; // unknown or missing fields

  const { v, ads, at } = parsed as Record<string, unknown>;
  if (typeof v !== "number" || !Number.isFinite(v)) return null;
  if (ads !== "granted" && ads !== "denied") return null;
  if (typeof at !== "string") return null;

  return { v, ads, at };
}

export function writeStoredConsent(ads: AdsChoice): void {
  if (typeof document === "undefined") return;

  const value: StoredConsent = { v: CONSENT_VERSION, ads, at: new Date().toISOString() };
  const attributes = [`Path=/`, `Max-Age=${MAX_AGE_SECONDS}`, `SameSite=Lax`];
  //  Secure only over https: on http://localhost a Secure cookie would be
  //  dropped by the browser and the banner would come back on every page.
  if (location.protocol === "https:") attributes.push("Secure");

  document.cookie = `${CONSENT_COOKIE}=${encodeURIComponent(JSON.stringify(value))}; ${attributes.join("; ")}`;
}
