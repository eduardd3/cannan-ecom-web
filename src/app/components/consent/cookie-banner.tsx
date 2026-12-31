"use client";

import Link from "next/link";
import { buttonClass, textLinkClass } from "@/app/components/form/styles";

type CookieBannerProps = {
  onAccept: () => void;
  onReject: () => void;
  onManage: (opener: HTMLElement) => void;
};

//  Reject and Accept share one class on purpose: neither may look more
//  prominent than the other. buttonClass is full width (the mobile grid
//  cells); from md up they shrink to their text plus 24px each side.
const choiceButton = `${buttonClass("secondary")} whitespace-nowrap md:w-auto md:px-6`;

//  Fixed to the bottom, so appearing after mount shifts nothing. Not a modal:
//  the page behind stays usable. Same 1200px width and gutters as Container.
export default function CookieBanner({ onAccept, onReject, onManage }: CookieBannerProps) {
  return (
    <section aria-label="Cookie notice" className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-linen text-charcoal">
      <div className="mx-auto w-full max-w-300 px-4 pt-5 pb-7 md:flex md:items-center md:gap-8 md:px-8 md:py-6">
        <p className="text-body-md leading-[1.55] md:flex-1">
          We use necessary cookies to run our site. If you accept, we also use Google advertising
          cookies and tell Google when you start checkout or make a purchase, so we can measure our
          ads. See our <Link href="/privacy" className={textLinkClass}>Privacy Policy</Link>.
        </p>
        <div className="md:flex md:items-center md:gap-3">
          <div className="mt-4 grid grid-cols-2 gap-3 md:mt-0 md:flex">
            <button type="button" className={choiceButton} onClick={onReject}>Reject all</button>
            <button type="button" className={choiceButton} onClick={onAccept}>Accept all</button>
          </div>
          {/* A button, not a link: it opens the panel, it doesn't navigate.
              min-h-11 keeps a 44px touch target. */}
          <button
            type="button"
            className={`${textLinkClass} mx-auto mt-2 flex min-h-11 w-fit items-center text-label-ui whitespace-nowrap md:mx-0 md:mt-0`}
            onClick={(event) => onManage(event.currentTarget)}
          >
            Manage preferences
          </button>
        </div>
      </div>
    </section>
  );
}
