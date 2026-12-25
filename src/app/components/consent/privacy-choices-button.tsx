"use client";

import { useConsent } from "./consent-provider";

//  "Your Privacy Choices" in both footers. A <button>, not a link: it opens
//  the panel on the current page instead of going anywhere. className comes
//  from the footer, so it matches that footer's other legal links.
export default function PrivacyChoicesButton({ className = "" }: { className?: string }) {
  const consent = useConsent();
  if (!consent) return null; // feature off: no tag id

  return (
    <button
      type="button"
      className={`cursor-pointer ${className}`}
      onClick={(event) => consent.openPreferences(event.currentTarget)}
    >
      Your Privacy Choices
    </button>
  );
}
