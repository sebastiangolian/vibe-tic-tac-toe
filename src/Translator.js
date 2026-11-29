import { DEFAULT_LANGUAGE, TRANSLATIONS } from "./translations.js";

// Looks up UI texts for the active language. Knows nothing about the DOM or about where the
// chosen language is stored.
export class Translator {
  #translations;
  #defaultLanguage;
  #language;

  /**
   * @param {Record<string, Record<string, string>>} translations texts keyed by language code
   * @param {string} defaultLanguage used initially and whenever a key or language is missing
   */
  constructor(translations = TRANSLATIONS, defaultLanguage = DEFAULT_LANGUAGE) {
    if (!Object.hasOwn(translations, defaultLanguage)) {
      throw new TypeError(`No translations for the default language: ${defaultLanguage}`);
    }

    this.#translations = translations;
    this.#defaultLanguage = defaultLanguage;
    this.#language = defaultLanguage;
  }

  get language() {
    return this.#language;
  }

  get defaultLanguage() {
    return this.#defaultLanguage;
  }

  /** @returns {string[]} supported language codes, the default one first */
  get languages() {
    const others = Object.keys(this.#translations).filter((code) => code !== this.#defaultLanguage);
    return [this.#defaultLanguage, ...others];
  }

  supports(language) {
    return typeof language === "string" && Object.hasOwn(this.#translations, language);
  }

  setLanguage(language) {
    if (!this.supports(language)) {
      throw new RangeError(`Unsupported language: ${String(language)}`);
    }
    this.#language = language;
  }

  /** Name of the given language written in that language, e.g. "Polski". */
  languageName(language) {
    return this.#lookup(language, "languageName") ?? language;
  }

  /**
   * @param {string} key
   * @param {Record<string, string>} [params] values for "{name}" placeholders
   * @returns {string} the text in the active language, falling back to the default language and
   *   finally to the key itself
   */
  translate(key, params = {}) {
    const template =
      this.#lookup(this.#language, key) ?? this.#lookup(this.#defaultLanguage, key) ?? key;

    return template.replace(/\{(\w+)\}/g, (placeholder, name) =>
      Object.hasOwn(params, name) ? String(params[name]) : placeholder
    );
  }

  #lookup(language, key) {
    const texts = this.#translations[language];
    return texts && Object.hasOwn(texts, key) ? texts[key] : undefined;
  }
}
