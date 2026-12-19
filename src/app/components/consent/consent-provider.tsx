"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { consentEnabled } from "@/lib/consent/config";
import { getServerSnapshot, getSnapshot, loadDecision, saveChoice, subscribe } from "@/lib/consent/store";
import CookieBanner from "./cookie-banner";
import PrivacyChoicesPanel from "./privacy-choices-panel";

type ConsentContextValue = {
  //  `opener` is the button that was clicked: focus goes back to it when the
  //  panel closes. Passed in rather than read from document.activeElement,
  //  because Safari doesn't focus a button on click.
  openPreferences: (opener: HTMLElement) => void;
};

const ConsentContext = createContext<ConsentContextValue | null>(null);

//  null when the feature is off (no tag id), so callers render nothing.
export function useConsent() {
  return useContext(ConsentContext);
}

//  Mounted once, in the root layout, around every page (storefront, /id and
//  admin alike). Renders no element of its own: the children as they are,
//  plus the fixed banner and the panel, which sit outside the page flow.
export default function ConsentProvider({ children }: { children: React.ReactNode }) {
  if (!consentEnabled) return children;
  return <ConsentManager>{children}</ConsentManager>;
}

function ConsentManager({ children }: { children: React.ReactNode }) {
  const decision = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [opener, setOpener] = useState<HTMLElement | null>(null);

  //  After mount, never during render: reads the cookie and GPC, decides,
  //  applies once. See lib/consent/store.ts.
  useEffect(() => {
    loadDecision();
  }, []);

  const value: ConsentContextValue = {
    openPreferences: (from) => {
      if (decision) setOpener(from);
    },
  };

  return (
    <ConsentContext value={value}>
      {children}
      {decision?.showBanner && (
        <CookieBanner
          onAccept={() => saveChoice("granted")}
          onReject={() => saveChoice("denied")}
          onManage={value.openPreferences}
        />
      )}
      {decision && opener && (
        <PrivacyChoicesPanel
          adsOn={decision.adsOn}
          gpcLocked={decision.gpcLocked}
          returnFocusTo={opener}
          onCancel={() => setOpener(null)}
          onSave={(adsOn) => {
            saveChoice(adsOn ? "granted" : "denied");
            setOpener(null);
          }}
        />
      )}
    </ConsentContext>
  );
}
