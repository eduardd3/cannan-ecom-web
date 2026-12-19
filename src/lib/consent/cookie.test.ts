import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readStoredConsent, writeStoredConsent } from "./cookie";
import { CONSENT_COOKIE, CONSENT_VERSION } from "./types";

//  The unit suite runs in Node, with no DOM. This fake mimics the one part of
//  document.cookie the helpers use: reading gives "name=value; ..." for every
//  stored cookie, and assigning "name=value; Attr; Attr" stores name=value and
//  drops the attributes (a browser keeps them, but never shows them on read).
//  `writes` keeps each raw assignment so the attributes can be checked.
function fakeDocument() {
  const jar = new Map<string, string>();
  const writes: string[] = [];
  return {
    writes,
    get cookie() {
      return [...jar].map(([name, value]) => `${name}=${value}`).join("; ");
    },
    set cookie(assignment: string) {
      writes.push(assignment);
      const [pair] = assignment.split(";");
      const eq = pair.indexOf("=");
      jar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1));
    },
  };
}

let doc: ReturnType<typeof fakeDocument>;

function setRawCookie(value: string) {
  doc.cookie = `${CONSENT_COOKIE}=${value}`;
}

beforeEach(() => {
  doc = fakeDocument();
  vi.stubGlobal("document", doc);
  vi.stubGlobal("location", { protocol: "https:" });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("readStoredConsent", () => {
  it("returns null when there is no cookie", () => {
    doc.cookie = "other=1";
    expect(readStoredConsent()).toBeNull();
  });

  it("reads back what writeStoredConsent wrote", () => {
    writeStoredConsent("denied");
    const stored = readStoredConsent();
    expect(stored).toEqual({ v: CONSENT_VERSION, ads: "denied", at: expect.any(String) });
    expect(Number.isNaN(Date.parse(stored!.at))).toBe(false);
  });

  it("finds the cookie among others", () => {
    doc.cookie = "first=1";
    writeStoredConsent("granted");
    doc.cookie = "last=2";
    expect(readStoredConsent()?.ads).toBe("granted");
  });

  it("returns null for malformed JSON", () => {
    setRawCookie(encodeURIComponent("{not json"));
    expect(readStoredConsent()).toBeNull();
  });

  it("returns null for a broken %-escape instead of throwing", () => {
    setRawCookie("%E0%A4%A");
    expect(readStoredConsent()).toBeNull();
  });

  it("returns null for an ads value that isn't granted or denied", () => {
    setRawCookie(encodeURIComponent(JSON.stringify({ v: 1, ads: "yes", at: "2026-01-01T00:00:00.000Z" })));
    expect(readStoredConsent()).toBeNull();
  });

  it("returns null when a field is missing", () => {
    setRawCookie(encodeURIComponent(JSON.stringify({ v: 1, ads: "granted" })));
    expect(readStoredConsent()).toBeNull();
  });

  it("returns null when there is an unknown field", () => {
    setRawCookie(encodeURIComponent(JSON.stringify({ v: 1, ads: "granted", at: "x", extra: true })));
    expect(readStoredConsent()).toBeNull();
  });

  it("returns null for wrong types", () => {
    setRawCookie(encodeURIComponent(JSON.stringify({ v: "1", ads: "granted", at: "2026-01-01" })));
    expect(readStoredConsent()).toBeNull();
    setRawCookie(encodeURIComponent(JSON.stringify({ v: 1, ads: "granted", at: 0 })));
    expect(readStoredConsent()).toBeNull();
  });

  it("returns null for JSON that isn't an object", () => {
    setRawCookie(encodeURIComponent("null"));
    expect(readStoredConsent()).toBeNull();
    setRawCookie(encodeURIComponent("[1,2,3]"));
    expect(readStoredConsent()).toBeNull();
  });
});

describe("writeStoredConsent", () => {
  it("writes Path, Max-Age of 365 days, SameSite=Lax and Secure over https, never HttpOnly", () => {
    writeStoredConsent("granted");
    const [assignment] = doc.writes;
    expect(assignment.startsWith(`${CONSENT_COOKIE}=`)).toBe(true);
    expect(assignment).toContain("Path=/");
    expect(assignment).toContain(`Max-Age=${365 * 24 * 60 * 60}`);
    expect(assignment).toContain("SameSite=Lax");
    expect(assignment).toContain("Secure");
    expect(assignment).not.toContain("HttpOnly");
  });

  it("leaves out Secure over http (local dev)", () => {
    vi.stubGlobal("location", { protocol: "http:" });
    writeStoredConsent("granted");
    expect(doc.writes[0]).not.toContain("Secure");
  });

  it("URL-encodes the value, so the JSON's commas and quotes can't break the cookie", () => {
    writeStoredConsent("granted");
    const value = doc.writes[0].split(";")[0].slice(`${CONSENT_COOKIE}=`.length);
    expect(value).not.toMatch(/[",{} ]/);
  });
});

describe("on the server", () => {
  it("reads null and writes nothing when there is no document", () => {
    vi.unstubAllGlobals();
    expect(typeof document).toBe("undefined");
    expect(readStoredConsent()).toBeNull();
    expect(() => writeStoredConsent("granted")).not.toThrow();
  });
});
