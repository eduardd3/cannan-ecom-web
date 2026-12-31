import type { StoredConsent, ConsentDecision} from "./types";
import { CONSENT_VERSION, CONSENT_MAX_AGE_DAYS } from "./types";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function resolveConsent(input: {
  stored: StoredConsent | null;
  gpc: boolean;
  now: Date;
}): ConsentDecision {
  if (input.gpc) return { adsOn: false, 
    showBanner: false,
    gpcLocked: true
  }
  if (input.stored !== null) {
    const {v, at} = input.stored;
    const storedDate = new Date(at);
    const ageDays = (input.now.getTime() - storedDate.getTime()) / MS_PER_DAY;
    // An invalid `at` makes ageDays NaN, and NaN < anything is false, so it counts as no choice.
    // A "granted" only counts for the version it was given under. A "denied"
    // counts whatever its version: a new version must not undo a refusal.
    const versionOk = v === CONSENT_VERSION || input.stored.ads === "denied";
    if (versionOk && ageDays < CONSENT_MAX_AGE_DAYS) {
      return {adsOn: input.stored.ads === "granted", showBanner: false, gpcLocked: false};
    }
  }
  // Opt-in: until the visitor chooses, ads are off and the tag never loads.
  return {adsOn: false, showBanner: true, gpcLocked: false};
}
