// Consent Mode "Basic": the Google tag loads only when advertising is on,
// which takes the visitor's own choice (decide.ts). It measures ads only: ad
// personalization is always off, because the pages someone views here can
// reveal their religious beliefs.
declare global {
  interface Window {
    dataLayer: unknown[];
    gtag: (...args: unknown[]) => void;
  }
}

// True once this page has set up the tag. A module-level variable lives as long
// as the module: kept across client-side navigations, reset by a full reload,
// which is also when the script is gone. Set before the script finishes
// downloading, because what the branches below need is "already set up".
let loaded = false;

export function applyConsent(adsOn: boolean): void {
  // No tag id: the consent feature is off.
  const tagId = process.env.NEXT_PUBLIC_GOOGLE_TAG_ID;
  if (!tagId) return;
  // window and document don't exist on the server.
  if (typeof window === "undefined") return;

  if (adsOn) {
    // Already set up: nothing to do. Also what makes a second call safe
    // (React Strict Mode runs effects twice in dev).
    if (loaded) return;
    loaded = true;

    // gtag() only queues commands on dataLayer; gtag.js runs the queue in order
    // when it loads. Keep any dataLayer that already exists.
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params -- gtag.js only runs `arguments` objects as commands
      window.dataLayer.push(arguments);
    };

    // Consent before config: config is what starts the tag, so the consent
    // state must already be in the queue ahead of it. No analytics on the site.
    window.gtag("consent", "default", {
      ad_storage: "granted",
      ad_user_data: "granted",
      ad_personalization: "denied",
      analytics_storage: "denied",
    });
    // The tag's own switch for the same thing: no data for remarketing lists.
    window.gtag("set", "allow_ad_personalization_signals", false);
    window.gtag("js", new Date());
    window.gtag("config", tagId);

    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(tagId)}`;
    document.head.appendChild(script);
    return;
  }

  // Never loaded: do nothing. Never load the tag just to deny it.
  if (!loaded) return;

  // Turned off mid-visit: a script that has run can't be unloaded, so tell it
  // consent changed instead. On the next full load, the stored "denied" keeps
  // the tag from loading at all.
  window.gtag("consent", "update", {
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
    analytics_storage: "denied",
  });
}

// Google Ads conversions. Called only by the components in
// app/components/analytics, and only once the consent decision says ads are on.
// Until these are filled in they do nothing.

export function trackPurchase(input: {
  transactionId: string;
  valueCents: number;
  currency: string;
}): void {
  const sendTo = process.env.NEXT_PUBLIC_GOOGLE_ADS_PURCHASE_SEND_TO;
  if (!sendTo) return;
  if (typeof window === "undefined") return;

  if (!loaded) return;

  window.gtag("event", "conversion", {
    send_to: sendTo,
    value: input.valueCents / 100,
    currency: input.currency.toUpperCase(),
    transaction_id: input.transactionId,
  });
}

export function trackBeginCheckout(input: {
  valueCents: number;
  currency: string;
}): void {
  const sendTo = process.env.NEXT_PUBLIC_GOOGLE_ADS_BEGIN_CHECKOUT_SEND_TO;
  if (!sendTo) return;
  if (typeof window === "undefined") return;

  if (!loaded) return;

  window.gtag("event", "conversion", {
    send_to: sendTo,
    value: input.valueCents / 100,
    currency: input.currency.toUpperCase(),
  });
}
