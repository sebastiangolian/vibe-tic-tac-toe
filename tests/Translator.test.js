import { describe, expect, it } from "vitest";

import { Translator } from "../src/Translator.js";
import { DEFAULT_LANGUAGE, TRANSLATIONS } from "../src/translations.js";

const TEST_TRANSLATIONS = {
  en: { languageName: "English", turn: "{mark}'s turn", onlyInEnglish: "Fallback" },
  pl: { languageName: "Polski", turn: "Ruch: {mark}" },
};

describe("translations", () => {
  it("default to English", () => {
    expect(DEFAULT_LANGUAGE).toBe("en");
  });

  it("support English, Polish and Spanish", () => {
    expect(Object.keys(TRANSLATIONS).sort()).toEqual(["en", "es", "pl"]);
  });

  it.each(Object.keys(TRANSLATIONS))("define every key of the default language in %s", (language) => {
    expect(Object.keys(TRANSLATIONS[language]).sort()).toEqual(
      Object.keys(TRANSLATIONS[DEFAULT_LANGUAGE]).sort()
    );
  });

  it.each(Object.keys(TRANSLATIONS))("keep the {mark} placeholder in %s", (language) => {
    expect(TRANSLATIONS[language].turn).toContain("{mark}");
    expect(TRANSLATIONS[language].win).toContain("{mark}");
  });
  it.each(Object.keys(TRANSLATIONS))("keep the cell label placeholders in %s", (language) => {
    for (const key of ["cell", "winningCell"]) {
      expect(TRANSLATIONS[language][key]).toContain("{row}");
      expect(TRANSLATIONS[language][key]).toContain("{column}");
      expect(TRANSLATIONS[language][key]).toContain("{content}");
    }
  });
  it.each(Object.keys(TRANSLATIONS))("keep the gameplay placeholders in %s", (language) => {
    const texts = TRANSLATIONS[language];
    for (const key of ["move", "computerPlayed"]) {
      expect(texts[key]).toContain("{row}");
      expect(texts[key]).toContain("{column}");
    }
    for (const key of ["move", "yourTurn", "statisticsWins"]) {
      expect(texts[key]).toContain("{mark}");
    }
  });
});

describe("Translator", () => {
  it("starts in the default language", () => {
    const translator = new Translator();

    expect(translator.language).toBe("en");
    expect(translator.translate("draw")).toBe("It's a draw!");
  });

  it("rejects translations without the default language", () => {
    expect(() => new Translator({ pl: {} }, "en")).toThrow(TypeError);
  });

  it("lists the default language first", () => {
    expect(new Translator(TEST_TRANSLATIONS, "pl").languages).toEqual(["pl", "en"]);
    expect(new Translator().languages).toEqual(["en", "pl", "es"]);
  });

  it("switches language", () => {
    const translator = new Translator();

    translator.setLanguage("es");

    expect(translator.language).toBe("es");
    expect(translator.translate("draw")).toBe("¡Empate!");
  });

  it.each([undefined, null, "de", "toString", 42])("rejects unsupported language %s", (language) => {
    const translator = new Translator();

    expect(translator.supports(language)).toBe(false);
    expect(() => translator.setLanguage(language)).toThrow(RangeError);
    expect(translator.language).toBe("en");
  });

  it("fills placeholders", () => {
    const translator = new Translator();
    translator.setLanguage("pl");

    expect(translator.translate("win", { mark: "O" })).toBe("Wygrywa O!");
  });

  it("leaves placeholders without a value untouched", () => {
    expect(new Translator().translate("turn")).toBe("{mark}'s turn");
  });

  it("falls back to the default language, then to the key", () => {
    const translator = new Translator(TEST_TRANSLATIONS, "en");
    translator.setLanguage("pl");

    expect(translator.translate("onlyInEnglish")).toBe("Fallback");
    expect(translator.translate("missing")).toBe("missing");
  });

  it("names each language in that language", () => {
    const translator = new Translator();

    expect(translator.languages.map((code) => translator.languageName(code))).toEqual([
      "English",
      "Polski",
      "Español",
    ]);
  });
});
