const STORAGE_KEY = "vibe-tic-tac-toe.language";

// Remembers the chosen language between visits. Storage can be unavailable (private mode,
// blocked site data), so every access is best-effort and never breaks the game.
export class LanguageStore {
  #storage;

  /** @param {Storage | null | undefined} storage e.g. window.localStorage */
  constructor(storage) {
    this.#storage = storage ?? null;
  }

  /** @returns {string | null} the saved language code, or null when none can be read */
  load() {
    try {
      return this.#storage?.getItem(STORAGE_KEY) ?? null;
    } catch {
      return null;
    }
  }

  save(language) {
    try {
      this.#storage?.setItem(STORAGE_KEY, language);
    } catch {
      // Not remembering the choice is acceptable; the language still changes for this visit.
    }
  }
}
