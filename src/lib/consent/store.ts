//  Client-only. Holds the visitor's current ConsentDecision outside React, so
//  ConsentProvider can read it with useSyncExternalStore.
//
//  Why a store instead of useState: the decision comes from outside React (a
//  cookie and navigator.globalPrivacyControl), and it must not be read during
//  the server render or the first client render, or the two HTMLs would
//  differ. useSyncExternalStore gives exactly that: during hydration it uses
//  getServerSnapshot (null, so no banner, same as the server), and after
//  loadDecision() runs on mount it re-renders with the real value.

import { readStoredConsent, writeStoredConsent } from "./cookie";
import { resolveConsent } from "./decide";
import { applyConsent } from "./gtag";
import type { AdsChoice, ConsentDecision } from "./types";

let decision: ConsentDecision | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSnapshot() {
  return decision;
}

//  Before mount, and on the server: no decision yet, so nothing renders.
export function getServerSnapshot() {
  return null;
}

//  Global Privacy Control isn't in TypeScript's DOM types yet.
function readGpc(): boolean {
  return (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}

function resolveNow(): ConsentDecision {
  return resolveConsent({ stored: readStoredConsent(), gpc: readGpc(), now: new Date() });
}

//  Called from the provider's mount effect. Only the first call does
//  anything, so applyConsent runs once per page load even though React Strict
//  Mode runs effects twice in dev, and even if the provider remounted.
export function loadDecision() {
  if (decision !== null) return;
  decision = resolveNow();
  emit();
  applyConsent(decision.adsOn);
}

//  A choice from the banner or the panel: store it, recompute, apply.
//  showBanner is forced off afterwards: the visitor just answered, so the
//  banner goes away even if the cookie couldn't be stored (cookies blocked),
//  which would otherwise make resolveConsent ask again on the spot.
export function saveChoice(ads: AdsChoice) {
  writeStoredConsent(ads);
  decision = { ...resolveNow(), showBanner: false };
  emit();
  applyConsent(decision.adsOn);
}
