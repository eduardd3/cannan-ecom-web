//  The Google tag id, inlined at build time (NEXT_PUBLIC_). Unset means the
//  whole consent feature is off: no banner, no panel, no footer link, no tag.
//  Lalo sets it in Vercel only once the Privacy Policy update is ready.
export const GOOGLE_TAG_ID = process.env.NEXT_PUBLIC_GOOGLE_TAG_ID;

export const consentEnabled = Boolean(GOOGLE_TAG_ID);
