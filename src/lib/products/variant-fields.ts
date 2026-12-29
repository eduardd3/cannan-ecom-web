// lib/products/variant-fields.ts
//
// Pure parsing for the variant form. No server imports: the form (a client
// component) uses the limits, and the server action uses the parsers.

import { isRestrictedGtin, isValidGtin, sameGtin } from "./gtin";

export const MAX_OPTION_LENGTH = 40;
export const MAX_SKU_LENGTH = 64;
export const MAX_MPN_LENGTH = 70; // Google's limit for mpn
export const MAX_PRICE_CENTS = 99_999_99; // $99,999.99
export const MAX_OPENING_STOCK = 10_000;
export const MAX_POSITION = 999;

/**
 * "24.99", "24.9", "24", "$1,024.50" → cents. Null for anything else,
 * including zero: nothing in the shop is free.
 */
export function parsePriceCents(value: string): number | null {
  const cleaned = value.trim().replace(/^\$/, "").replace(/,/g, "");
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  if (!Number.isSafeInteger(cents) || cents <= 0 || cents > MAX_PRICE_CENTS) return null;
  return cents;
}

/** Cents → the price field's text, e.g. 2499 → "24.99". */
export function formatPriceInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

/** Uppercased and trimmed. Letters, digits, and - _ . only; must start with a letter or digit. */
export function normalizeSku(value: string): string | null {
  const sku = value.trim().toUpperCase();
  if (sku.length === 0 || sku.length > MAX_SKU_LENGTH) return null;
  return /^[A-Z0-9][A-Z0-9._-]*$/.test(sku) ? sku : null;
}

export type Parsed<T> = { ok: true; value: T } | { ok: false };

/** Optional: blank is null. Our own stock code, with the SKU's format; admin only. */
export function parseInventorySku(value: string): Parsed<string | null> {
  if (value.trim() === "") return { ok: true, value: null };
  const inventorySku = normalizeSku(value);
  return inventorySku ? { ok: true, value: inventorySku } : { ok: false };
}

/** Optional: blank is null. Otherwise 10 letters or digits, uppercased. */
export function parseAsin(value: string): Parsed<string | null> {
  const asin = value.trim().toUpperCase();
  if (asin === "") return { ok: true, value: null };
  return /^[A-Z0-9]{10}$/.test(asin) ? { ok: true, value: asin } : { ok: false };
}

/**
 * Optional: blank is null. A GTIN-8, UPC (12), EAN (13), or GTIN-14 from the
 * packaging, spaces and hyphens ignored, with a valid check digit so a typo
 * doesn't reach Google.
 */
export function parseGtin(value: string): Parsed<string | null> {
  const gtin = value.replace(/[\s-]/g, "");
  if (gtin === "") return { ok: true, value: null };
  return isValidGtin(gtin) ? { ok: true, value: gtin } : { ok: false };
}

/**
 * Why the GS1 verified box can't be saved ticked, or null when it can.
 * `gtin` is parseGtin's value. `saved` is the variant as stored, or null when
 * adding one. A verified variant whose GTIN changes keeps its box ticked in
 * the edit form, so that save is refused: the new number needs its own
 * lookup. Ticking the box on an unverified variant is deliberate, so a new
 * number there is fine.
 */
export function verifiedGtinProblem(
  ticked: boolean,
  gtin: string | null,
  saved: { gtin: string | null; gtinVerified: boolean } | null,
): string | null {
  if (!ticked) return null;
  if (gtin === null) return "Enter the GTIN before marking it GS1 verified.";
  if (isRestrictedGtin(gtin)) {
    return "Google doesn't accept this GTIN (restricted, coupon, or bulk range), so it can't be marked verified.";
  }
  if (saved?.gtinVerified && saved.gtin !== null && !sameGtin(saved.gtin, gtin)) {
    return "The GTIN changed. Untick GS1 verified, save, then verify the new number.";
  }
  return null;
}

/** Optional: trimmed, blank is null. The supplier's model number, never the SKU. */
export function parseMpn(value: string): Parsed<string | null> {
  const mpn = value.trim();
  if (mpn === "") return { ok: true, value: null };
  return mpn.length <= MAX_MPN_LENGTH ? { ok: true, value: mpn } : { ok: false };
}

// Decimal(6, 2) in the database.
export const MAX_INCHES = 9_999.99;

/** Inches as text the database stores exactly, e.g. "3.5". */
export type Dimensions = { heightIn: string; widthIn: string; depthIn: string };

/** "3.5", "8", "0.25" → "3.5", "8", "0.25". Null for zero, negatives, junk, or more than two decimals. */
function parseInches(value: string): string | null {
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(value.trim());
  if (!match) return null;
  const n = Number(match[0]);
  return n > 0 && n <= MAX_INCHES ? String(n) : null;
}

/**
 * Height, width, depth. All blank is null (no dimensions); otherwise all
 * three must be set and above zero, as the database requires.
 */
export function parseDimensions(height: string, width: string, depth: string): Parsed<Dimensions | null> | { ok: false; message: string } {
  const raw = [height, width, depth];
  if (raw.every((value) => value.trim() === "")) return { ok: true, value: null };
  if (raw.some((value) => value.trim() === "")) {
    return { ok: false, message: "Enter all three dimensions, or leave them all blank." };
  }
  const [heightIn, widthIn, depthIn] = raw.map(parseInches);
  if (heightIn === null || widthIn === null || depthIn === null) {
    return { ok: false, message: "Dimensions are inches above zero, with up to two decimals, like 3.5." };
  }
  return { ok: true, value: { heightIn, widthIn, depthIn } };
}

/** Both null = the product's default variant. */
export type OptionValues = { option1Value: string | null; option2Value: string | null };

/** The product's option names; both null = no options. */
export type OptionNames = { option1Name: string | null; option2Name: string | null };

/** Trimmed with inner spaces collapsed; blank is null. */
function normalizeOption(value: string): string | null {
  return value.trim().replace(/\s+/g, " ") || null;
}

/**
 * Option names (product form) or values (variant form), option 1 first.
 * Option 2 alone is an error. Whether values match the product's names is
 * checked against the product, in lib/products/variants.
 */
export function parseOptionPair(first: string, second: string): Parsed<[string | null, string | null]> | { ok: false; message: string } {
  const a = normalizeOption(first);
  const b = normalizeOption(second);
  if (b && !a) return { ok: false, message: "Fill in option 1 before option 2." };
  if ((a?.length ?? 0) > MAX_OPTION_LENGTH || (b?.length ?? 0) > MAX_OPTION_LENGTH) {
    return { ok: false, message: `Keep options to ${MAX_OPTION_LENGTH} characters or fewer.` };
  }
  return { ok: true, value: [a, b] };
}

/** A whole number from 0 to max. Blank is `blank`. */
export function parseWholeNumber(value: string, max: number, blank: number | null): Parsed<number | null> {
  const trimmed = value.trim();
  if (trimmed === "") return { ok: true, value: blank };
  if (!/^\d+$/.test(trimmed)) return { ok: false };
  const n = Number(trimmed);
  return n <= max ? { ok: true, value: n } : { ok: false };
}
