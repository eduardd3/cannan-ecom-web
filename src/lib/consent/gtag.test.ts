import { describe, it } from "vitest";

//  Lalo writes trackPurchase and trackBeginCheckout; these become real tests then.
describe("trackPurchase", () => {
  it.todo("does nothing when NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_SEND_TO is unset");
  it.todo("does nothing, and never loads the tag, when window.gtag isn't set up");
  it.todo("sends a conversion with send_to, value in dollars, upper-case currency and the transaction id");
});

describe("trackBeginCheckout", () => {
  it.todo("does nothing when NEXT_PUBLIC_GOOGLE_ADS_BEGIN_CHECKOUT_SEND_TO is unset");
  it.todo("does nothing, and never loads the tag, when window.gtag isn't set up");
  it.todo("sends a conversion with send_to, value in dollars and upper-case currency, without a transaction id");
});
