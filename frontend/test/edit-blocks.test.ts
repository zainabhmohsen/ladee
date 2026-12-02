import { describe, expect, it } from "vitest";
import { needsTranslation, plain } from "@/presentation/edit/blocks";

describe("needsTranslation", () => {
  it("flags missing text and English left in Arabic or French", () => {
    expect(needsTranslation("ar", " ", "Hello")).toBe("empty");
    expect(needsTranslation("ar", "<p>Find care across Lebanon</p>", "Find care across Lebanon")).toBe("english");
    expect(needsTranslation("fr", "Find care across Lebanon", "Find care across Lebanon")).toBe("english");
  });

  it("accepts translations, and names that stay the same in every language", () => {
    expect(needsTranslation("ar", "ابحثوا عن رعاية", "Find care")).toBeNull();
    expect(needsTranslation("fr", "Trouver des soins", "Find care")).toBeNull();
    expect(needsTranslation("ar", "LADEE", "LADEE")).toBeNull();
    expect(needsTranslation("fr", "SCN1A · EEG", "SCN1A · EEG")).toBeNull();
    expect(needsTranslation("en", "Anything", "Anything")).toBeNull();
  });

  it("reads text without tags", () => {
    expect(plain("<b>A</b>&amp;<i>B</i>")).toBe("A & B");
  });
});
