import { describe, expect, it } from "vitest";
import { safeWebsites, telUrl } from "@/application/use-cases/contact-links";
import { displayPlaces, filterProviders, pageCount, pageOf } from "@/application/use-cases/directory-filter";
import { knownFrom, returnLabel, returnNames } from "@/application/use-cases/return-links";
import { localizeHref, slugOfPath, switchLocale } from "@/application/use-cases/site-links";
import type { Provider } from "@/domain/entities/directory";

const row = (over: Partial<Provider> & { code: string; name: string }): Provider => ({
  sortName: over.name, aliases: [], categories: ["c"], governorates: ["beirut"], serviceTexts: [], locations: [], searchLocations: [],
  regions: [], phones: [], phoneNotes: [], emails: [], websites: [], notes: [], websiteOnly: false, officialListing: false, ...over,
});

describe("site links", () => {
  it("adds the language to the site's own links only", () => {
    expect(localizeHref("/treatments#x", "en")).toBe("/en/treatments#x");
    expect(localizeHref("/", "ar")).toBe("/ar");
    expect(localizeHref("/?from=/x", "fr")).toBe("/fr?from=/x");
    expect(localizeHref("/assets/a.pdf", "en")).toBe("/assets/a.pdf");
    expect(localizeHref("https://x.org", "en")).toBe("https://x.org");
    expect(localizeHref("//evil.com", "en")).toBe("//evil.com");
    expect(localizeHref("#top", "en")).toBe("#top");
    expect(localizeHref("/en/about", "ar")).toBe("/en/about");
  });

  it("switches language and maps paths to slugs", () => {
    expect(switchLocale("/en/treatments", "fr")).toBe("/fr/treatments");
    expect(switchLocale("/ar", "en")).toBe("/en");
    expect(slugOfPath("/")).toBe("home");
    expect(slugOfPath("/registry#x")).toBe("registry");
  });
});

describe("return links", () => {
  const names = returnNames({ "return:/": "Home", "return:/resources": "Resources", "search.title": "x" });
  it("names known pages in each language", () => {
    expect(returnLabel("en", "/resources#a", names)).toBe("← Back to Resources");
    expect(returnLabel("fr", "/", names)).toBe("← Retour à Home");
    expect(returnLabel("ar", "/resources", names)).toBe("العودة إلى Resources ←");
    expect(returnLabel("en", "/nope", names)).toBe("");
  });
  it("only follows ?from= to the site's own known pages", () => {
    expect(knownFrom("?from=/resources%23diagnosis", names)).toBe("/resources#diagnosis");
    expect(knownFrom("?from=https://evil.com", names)).toBe("");
    expect(knownFrom("?from=/secret", names)).toBe("");
  });
});

describe("directory", () => {
  const rows = [
    row({ code: "1", name: "Centre Électro", phones: ["01 234 567"] }),
    row({ code: "2", name: "مركز الإصغاء", governorates: ["south-lebanon"] }),
  ];
  it("matches without accents or Arabic letter forms, and by phone digits", () => {
    expect(filterProviders(rows, { text: "electro", governorate: "" }).map((r) => r.code)).toEqual(["1"]);
    expect(filterProviders(rows, { text: "الاصغاء", governorate: "" }).map((r) => r.code)).toEqual(["2"]);
    expect(filterProviders(rows, { text: "1234567", governorate: "" }).map((r) => r.code)).toEqual(["1"]);
    expect(filterProviders(rows, { text: "", governorate: "south-lebanon" }).map((r) => r.code)).toEqual(["2"]);
    expect(filterProviders(rows, { text: "", governorate: "", exactProvider: "2" }).map((r) => r.code)).toEqual(["2"]);
  });
  it("pages by 24 and does not repeat a governorate already named", () => {
    expect(pageCount(0)).toBe(1);
    expect(pageCount(49)).toBe(3);
    expect(pageOf([...Array(30).keys()], 1)).toEqual([24, 25, 26, 27, 28, 29]);
    expect(displayPlaces(["Hamra, Beirut"], ["Beirut", "Mount Lebanon"])).toEqual(["Hamra, Beirut", "Mount Lebanon"]);
  });
});

describe("contact links", () => {
  it("dials Lebanese numbers as the old site did", () => {
    expect(telUrl("01 234 567")).toBe("tel:+9611234567");
    expect(telUrl("03-123456")).toBe("tel:+9613123456");
    expect(telUrl("961-5-471555 ext. 12")).toBe("tel:+9615471555;ext=12");
    expect(telUrl("ask at reception")).toBe("");
  });
  it("keeps only plain web addresses", () => {
    expect(safeWebsites(["https://a.org", "javascript:alert(1)", "https://u:p@x.org", "nonsense"])).toEqual(["https://a.org"]);
  });
});
