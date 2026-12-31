"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { buttonClass, textLinkClass } from "@/app/components/form/styles";
import GoldRule from "@/app/components/gold-rule";

type PrivacyChoicesPanelProps = {
  adsOn: boolean;
  gpcLocked: boolean;
  returnFocusTo: HTMLElement;
  onCancel: () => void;
  onSave: (adsOn: boolean) => void;
};

const actionButton = `${buttonClass("secondary")} whitespace-nowrap md:w-auto md:px-6`;
const saveButton = `${buttonClass("primary")} whitespace-nowrap md:w-auto md:px-6`;

//  Mounted only while open (the provider renders it when there's an opener),
//  so the switch starts from the current state every time it opens.
//
//  A native <dialog> opened with showModal(), which provides the modal
//  behavior for us: the rest of the page becomes inert (no focus, no clicks,
//  hidden from screen readers), so focus is trapped without any Tab-key code;
//  it renders in the top layer above everything; Escape fires `cancel`; and
//  ::backdrop is the overlay. Page scroll isn't covered, so it's locked here.
export default function PrivacyChoicesPanel({ adsOn, gpcLocked, returnFocusTo, onCancel, onSave }: PrivacyChoicesPanelProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [checked, setChecked] = useState(adsOn && !gpcLocked);
  const headingId = useId();
  const adsLabelId = useId();
  const adsDescriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const root = document.documentElement;
    const previousOverflow = root.style.overflow;
    root.style.overflow = "hidden";

    dialog.showModal();
    //  showModal() would focus the first control (the switch); the heading
    //  goes first instead, so a screen reader announces the panel's title.
    headingRef.current?.focus();

    return () => {
      dialog.close();
      root.style.overflow = previousOverflow;
      //  Back to the button that opened the panel. After Save from the
      //  banner, that button is gone (the banner hid), so focus stays where
      //  the browser puts it.
      if (returnFocusTo.isConnected) returnFocusTo.focus();
    };
  }, [returnFocusTo]);

  return (
    <dialog
      ref={dialogRef}
      aria-modal="true"
      aria-labelledby={headingId}
      //  Escape: the browser would close the dialog itself and leave React's
      //  state saying "open". Cancel through state instead.
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      //  A click on the ::backdrop is reported on the <dialog> itself. The
      //  dialog has no padding (the inner div has it all), so a click inside
      //  the panel never has the dialog as its target.
      onClick={(event) => {
        if (event.target === dialogRef.current) onCancel();
      }}
      className="mx-0 mt-auto mb-0 max-h-full w-full max-w-full overflow-y-auto bg-gallery-white text-charcoal backdrop:bg-charcoal/45 md:m-auto md:w-130 md:max-w-[calc(100%-2rem)]"
    >
      <div className="px-4 py-7 md:p-10">
        <p className="text-label-eyebrow text-gold-ink uppercase">Privacy</p>
        <h2
          id={headingId}
          ref={headingRef}
          tabIndex={-1}
          className="mt-2 font-serif text-[1.375rem] leading-[1.3] font-normal outline-none md:text-headline-md md:font-normal"
        >
          Your privacy choices
        </h2>
        <GoldRule className="mt-3.5 md:mt-4" />

        {gpcLocked && (
          <p className="mt-5 border-l-2 border-gold-ink bg-linen px-4 py-3 text-caption md:mt-6">
            Your browser&apos;s Global Privacy Control signal has been honored.
          </p>
        )}

        <div className="mt-6">
          <div className="flex items-center justify-between gap-4 border-b border-hairline pb-4.5 md:gap-6 md:pb-5">
            <div>
              <p className="text-label-ui">Necessary</p>
              <p className="mt-1 text-caption leading-normal text-stone">Required for the site to function.</p>
            </div>
            <p className="shrink-0 text-caption text-stone">Always active</p>
          </div>

          <div className="flex items-center justify-between gap-4 pt-4.5 md:gap-6 md:pt-5">
            <div>
              <p id={adsLabelId} className="text-label-ui">Advertising</p>
              <p id={adsDescriptionId} className="mt-1 text-caption leading-normal text-stone">
                Off unless you turn it on. Tells Google when you start checkout or make a purchase,
                so we can measure our ads. Not used to personalize ads.
              </p>
            </div>
            <Switch
              checked={checked}
              locked={gpcLocked}
              labelledBy={adsLabelId}
              describedBy={adsDescriptionId}
              onChange={setChecked}
            />
          </div>
        </div>

        <p className="mt-6 text-caption text-stone md:mt-7">
          For details, see our{" "}
          {/* Closes the panel too: the root layout stays mounted across a
              client-side navigation, so it would otherwise stay open on the
              Privacy page. */}
          <Link href="/privacy" className={textLinkClass} onClick={onCancel}>Privacy Policy</Link>.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3 md:mt-7 md:flex md:justify-end">
          <button type="button" className={actionButton} onClick={onCancel}>Cancel</button>
          <button type="button" className={saveButton} onClick={() => onSave(gpcLocked ? false : checked)}>
            Save preferences
          </button>
        </div>
      </div>
    </dialog>
  );
}

type SwitchProps = {
  checked: boolean;
  locked: boolean;
  labelledBy: string;
  describedBy: string;
  onChange: (checked: boolean) => void;
};

//  52×44 hit area (transparent) around a 44×24 track. The knob's left/top are
//  measured inside the track's 1px border, which is what makes 3px and 23px
//  leave the same 4px gap on each side. Locked (GPC): shown off and disabled.
function Switch({ checked, locked, labelledBy, describedBy, onChange }: SwitchProps) {
  const on = checked && !locked;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      disabled={locked}
      onClick={() => onChange(!on)}
      className="relative h-11 w-13 shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-45"
    >
      <span
        aria-hidden="true"
        className={`absolute top-2.5 left-1 h-6 w-11 rounded-control border ${on ? "border-charcoal bg-charcoal" : "border-stone bg-gallery-white"}`}
      >
        <span
          className={`absolute top-0.75 size-4 rounded-[2px] transition-[left] duration-150 motion-reduce:transition-none ${on ? "left-5.75 bg-gallery-white" : "left-0.75 bg-stone"}`}
        />
      </span>
    </button>
  );
}
