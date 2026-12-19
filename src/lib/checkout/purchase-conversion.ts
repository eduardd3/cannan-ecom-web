import type Stripe from "stripe";

export type PurchaseConversionProps = {
  transactionId: string;
  valueCents: number;
  currency: string;
};

//  What the checkout return page reports to Google Ads as a purchase, or null
//  when it shouldn't report one.
//
//  - Only a complete, paid session. A delayed method (e.g. bank debit) is
//    "unpaid" here and can still fail, which would count a sale that never
//    happened.
//  - transactionId is the session id: it exists before the webhook makes the
//    order, it's unique per purchase, and it's the same on reload, so Google
//    drops repeats.
//  - The subtotal, not the total: the total includes sales tax, which isn't
//    revenue. Cents and Stripe's raw currency ("usd"); trackPurchase converts.
export function purchaseConversionProps(
  session: Pick<Stripe.Checkout.Session, "id" | "status" | "payment_status" | "amount_subtotal" | "currency">,
): PurchaseConversionProps | null {
  if (session.status !== "complete" || session.payment_status === "unpaid") return null;
  if (session.amount_subtotal === null || session.currency === null) return null;
  return { transactionId: session.id, valueCents: session.amount_subtotal, currency: session.currency };
}
