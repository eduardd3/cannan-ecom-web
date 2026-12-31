"use client";

import { useEffect, useRef } from "react";

import { useConsentDecision } from "@/app/components/consent/consent-provider";
import { trackPurchase } from "@/lib/consent/gtag";
import type { PurchaseConversionProps } from "@/lib/checkout/purchase-conversion";

//  Reports the purchase to Google Ads once, after the consent provider has
//  decided, and only if ads are on. Reporting is what loads the Google tag, so
//  use this only on pages whose address and title name no product. Renders
//  nothing.
//
//  The ref stops a second call within this mount (Strict Mode's double
//  effect, or a later Accept after a Reject). A new mount (a reload) does call
//  again, and Google drops it because the transaction id is the same.
export default function PurchaseConversion({ transactionId, valueCents, currency }: PurchaseConversionProps) {
  const decision = useConsentDecision();
  const fired = useRef(false);

  useEffect(() => {
    if (fired.current || !decision?.adsOn) return;
    fired.current = true;
    trackPurchase({ transactionId, valueCents, currency });
  }, [decision, transactionId, valueCents, currency]);

  return null;
}
