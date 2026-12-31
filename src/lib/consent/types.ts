//  Shared shapes for the cookie consent feature. The cookie helpers
//  (cookie.ts) read and write StoredConsent; resolveConsent (decide.ts)
//  turns it, plus the GPC signal, into a ConsentDecision the UI renders.

export const CONSENT_COOKIE = "cannan_consent";
//  Raise it when what "granted" means changes: older grants are then asked
//  again (older refusals still stand, see decide.ts).
//  1: ads were on until the visitor opted out. 2: off until they opt in.
export const CONSENT_VERSION = 2;
export const CONSENT_MAX_AGE_DAYS = 365;

export type AdsChoice = "granted" | "denied";

export type StoredConsent = {
  v: number;       // CONSENT_VERSION when written
  ads: AdsChoice;
  at: string;      // ISO date when written
};

export type ConsentDecision = {
  adsOn: boolean;       // the effective state right now
  showBanner: boolean;
  gpcLocked: boolean;   // GPC is on: switch shown off and disabled
};
