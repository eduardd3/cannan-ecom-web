import { describe, expect, it } from "vitest";

import { purchaseConversionProps } from "./purchase-conversion";

type Session = Parameters<typeof purchaseConversionProps>[0];

const session = (overrides: Partial<Session> = {}): Session => ({
  id: "cs_test_123",
  status: "complete",
  payment_status: "paid",
  amount_subtotal: 1999,
  currency: "usd",
  ...overrides,
});

describe("purchaseConversionProps", () => {
  it("returns the session id, subtotal in cents and raw currency for a paid session", () => {
    expect(purchaseConversionProps(session())).toEqual({
      transactionId: "cs_test_123",
      valueCents: 1999,
      currency: "usd",
    });
  });

  it("counts a no-payment-required session as paid", () => {
    expect(purchaseConversionProps(session({ payment_status: "no_payment_required" }))).not.toBeNull();
  });

  it("returns null while a delayed payment is still unpaid", () => {
    expect(purchaseConversionProps(session({ payment_status: "unpaid" }))).toBeNull();
  });

  it("returns null for an expired or open session", () => {
    expect(purchaseConversionProps(session({ status: "expired", payment_status: "unpaid" }))).toBeNull();
    expect(purchaseConversionProps(session({ status: "open", payment_status: "unpaid" }))).toBeNull();
  });

  it("returns null when Stripe has no subtotal or currency", () => {
    expect(purchaseConversionProps(session({ amount_subtotal: null }))).toBeNull();
    expect(purchaseConversionProps(session({ currency: null }))).toBeNull();
  });
});
