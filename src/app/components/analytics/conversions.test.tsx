import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useConsentDecision } from "@/app/components/consent/consent-provider";
import { trackBeginCheckout, trackPurchase } from "@/lib/consent/gtag";
import type { ConsentDecision } from "@/lib/consent/types";
import BeginCheckout from "./begin-checkout";
import PurchaseConversion from "./purchase-conversion";

//  The decision is set by each test; the tracking functions are spies.
vi.mock("@/app/components/consent/consent-provider", () => ({ useConsentDecision: vi.fn() }));
vi.mock("@/lib/consent/gtag", () => ({ trackPurchase: vi.fn(), trackBeginCheckout: vi.fn() }));

const decide = (adsOn: boolean): ConsentDecision => ({ adsOn, showBanner: false, gpcLocked: false });

const setDecision = (decision: ConsentDecision | null) => vi.mocked(useConsentDecision).mockReturnValue(decision);

beforeEach(() => {
  vi.clearAllMocks();
});

//  Both components follow the same rules, so the same three cases run for each.
const purchaseProps = { transactionId: "cs_test_123", valueCents: 1999, currency: "usd" };
const beginProps = { valueCents: 4500, currency: "usd" };

const cases = [
  {
    name: "PurchaseConversion",
    track: trackPurchase,
    props: purchaseProps,
    element: () => <PurchaseConversion {...purchaseProps} />,
  },
  {
    name: "BeginCheckout",
    track: trackBeginCheckout,
    props: beginProps,
    element: () => <BeginCheckout {...beginProps} />,
  },
];

describe.each(cases)("$name", ({ track, props, element }) => {
  //  React runs child effects before the provider's; before the provider has
  //  decided (and set up the tag) nothing may be sent.
  it("waits for the decision, then calls once with the exact props", () => {
    setDecision(null);
    const { rerender } = render(element());
    expect(track).not.toHaveBeenCalled();

    setDecision(decide(true));
    rerender(element());
    expect(track).toHaveBeenCalledTimes(1);
    expect(track).toHaveBeenCalledWith(props);
  });

  it("never calls when ads are off", () => {
    setDecision(decide(false));
    const { rerender } = render(element());
    rerender(element());
    expect(track).not.toHaveBeenCalled();
  });

  //  Strict Mode and later renders must not double count within one mount.
  it("calls only once across re-renders and a new decision object", () => {
    setDecision(decide(true));
    const { rerender } = render(element());
    rerender(element());
    setDecision(decide(true)); // e.g. Accept again: a new object, same answer
    rerender(element());
    expect(track).toHaveBeenCalledTimes(1);
  });
});
