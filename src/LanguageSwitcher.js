// Fills the language <select> and translates the static page texts marked with data-i18n
// (text content) or data-i18n-aria-label (aria-label). Reports the user's choice through a
// callback, without knowing how the game reacts to it.
export class LanguageSwitcher {
  #root;
  #selectElement;
  #translator;

  /**
   * @param {Document} root the document whose static texts are translated
   * @param {HTMLSelectElement} selectElement
   * @param {import("./Translator.js").Translator} translator
   * @param {(language: string) => void} onLanguageSelected
   */
  constructor(root, selectElement, translator, onLanguageSelected) {
    this.#root = root;
    this.#selectElement = selectElement;
    this.#translator = translator;

    this.#renderOptions();
    this.#selectElement.addEventListener("change", () => {
      onLanguageSelected(this.#selectElement.value);
    });
  }

  /** Shows the page in the translator's active language. */
  apply() {
    const language = this.#translator.language;

    this.#selectElement.value = language;
    this.#root.documentElement.lang = language;

    this.#root.querySelectorAll("[data-i18n]").forEach((element) => {
      element.textContent = this.#translator.translate(element.dataset.i18n);
    });
    this.#root.querySelectorAll("[data-i18n-aria-label]").forEach((element) => {
      element.setAttribute("aria-label", this.#translator.translate(element.dataset.i18nAriaLabel));
    });
  }

  #renderOptions() {
    this.#selectElement.innerHTML = "";

    for (const language of this.#translator.languages) {
      const option = this.#root.createElement("option");
      option.value = language;
      option.lang = language;
      option.textContent = this.#translator.languageName(language);
      this.#selectElement.appendChild(option);
    }
  }
}
