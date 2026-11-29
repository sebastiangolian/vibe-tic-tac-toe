const DEFAULT_KEY = "vibe-tic-tac-toe:statistics";

// Persists GameStatistics in Web Storage (localStorage in the browser).
// Storage can be missing or throw (private browsing, blocked site data, quota exceeded), and
// saved data can be edited by hand, so every failure falls back to empty statistics instead of
// breaking the game.
export class LocalStorageStatisticsStore {
  #storage;
  #key;

  /**
   * @param {Storage | null} storage e.g. window.localStorage; null keeps results for this page
   *   visit only
   * @param {string} key
   */
  constructor(storage, key = DEFAULT_KEY) {
    this.#storage = storage;
    this.#key = key;
  }

  load() {
    try {
      const raw = this.#storage?.getItem(this.#key);
      if (raw == null) {
        return null;
      }
      const data = JSON.parse(raw);
      return LocalStorageStatisticsStore.#isValid(data) ? data : null;
    } catch {
      return null;
    }
  }

  save(tallies) {
    try {
      this.#storage?.setItem(this.#key, JSON.stringify(tallies));
    } catch {
      // Not being able to save statistics must never interrupt the game.
    }
  }

  static #isValid(data) {
    return (
      LocalStorageStatisticsStore.#isPlainObject(data) &&
      Object.values(data).every(
        (tally) =>
          LocalStorageStatisticsStore.#isPlainObject(tally) &&
          LocalStorageStatisticsStore.#isCount(tally.draws) &&
          LocalStorageStatisticsStore.#isPlainObject(tally.wins) &&
          Object.values(tally.wins).every(LocalStorageStatisticsStore.#isCount)
      )
    );
  }

  static #isPlainObject(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  static #isCount(value) {
    return Number.isInteger(value) && value >= 0;
  }
}
