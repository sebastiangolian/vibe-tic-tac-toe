// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

import { LanguageSwitcher } from "../src/LanguageSwitcher.js";
import { Translator } from "../src/Translator.js";

describe("LanguageSwitcher", () => {
  let selectElement;
  let translator;
  let onLanguageSelected;
  let switcher;

  const optionValues = () => [...selectElement.options].map((option) => option.value);

  beforeEach(() => {
    document.documentElement.lang = "en";
    document.head.innerHTML = '<title data-i18n="title">Tic-Tac-Toe</title>';
    document.body.innerHTML = `
      <select id="language-select"></select>
      <h1 data-i18n="title">Tic-Tac-Toe</h1>
      <button id="reset" data-i18n="newGame">New Game</button>
      <div id="labelled" data-i18n-aria-label="language"></div>
    `;
    selectElement = document.getElementById("language-select");
    translator = new Translator();
    onLanguageSelected = vi.fn();
    switcher = new LanguageSwitcher(document, selectElement, translator, onLanguageSelected);
  });

  it("offers every supported language by its own name, English first", () => {
    expect(optionValues()).toEqual(["en", "pl", "es"]);
    expect([...selectElement.options].map((option) => option.textContent)).toEqual([
      "English",
      "Polski",
      "Español",
    ]);
  });

  it("reports the selected language", () => {
    selectElement.value = "es";
    selectElement.dispatchEvent(new Event("change"));

    expect(onLanguageSelected).toHaveBeenCalledWith("es");
  });

  it("translates the static texts into the active language", () => {
    translator.setLanguage("pl");

    switcher.apply();

    expect(document.title).toBe("Kółko i krzyżyk");
    expect(document.querySelector("h1").textContent).toBe("Kółko i krzyżyk");
    expect(document.getElementById("reset").textContent).toBe("Nowa gra");
    expect(document.getElementById("labelled").getAttribute("aria-label")).toBe("Język");
  });

  it("updates the page language and the selected option", () => {
    translator.setLanguage("es");

    switcher.apply();

    expect(document.documentElement.lang).toBe("es");
    expect(selectElement.value).toBe("es");
  });

  it("switches back to English", () => {
    translator.setLanguage("es");
    switcher.apply();
    translator.setLanguage("en");
    switcher.apply();

    expect(document.getElementById("reset").textContent).toBe("New Game");
    expect(document.documentElement.lang).toBe("en");
  });
});
