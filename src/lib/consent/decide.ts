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
    if (v == CONSENT_VERSION && ageDays < CONSENT_MAX_AGE_DAYS) {
      return {adsOn: input.stored.ads === "granted", showBanner: false, gpcLocked: false};
    }
  }
  return {adsOn: true, showBanner: true, gpcLocked: false};
}
