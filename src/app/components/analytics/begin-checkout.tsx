"use client";

import { useEffect, useRef } from "react";

import { useConsentDecision } from "@/app/components/consent/consent-provider";
import { trackBeginCheckout } from "@/lib/consent/gtag";

type BeginCheckoutProps = {
  //  Stripe's session subtotal in cents, and its raw currency ("usd").
  valueCents: number;
  currency: string;
};

//  Reports "begin checkout" to Google Ads once per mount, after the consent
//  provider has decided, and only if ads are on. Reporting is what loads the
//  Google tag, so use this only on pages whose address and title name no
//  product. Renders nothing. There is no
//  transaction id here; the conversion action counts one per ad click.
export default function BeginCheckout({ valueCents, currency }: BeginCheckoutProps) {
  const decision = useConsentDecision();
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current || !decision?.adsOn) return;
    fired.current = true;
    trackBeginCheckout({ valueCents, currency });
  }, [decision, valueCents, currency]);

  return null;
}
