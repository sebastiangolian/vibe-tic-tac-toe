import { GAME_STATUS } from "./WinStrategy.js";

/**
 * Results recorded for one game mode.
 *
 * @typedef {Object} Tally
 * @property {Record<string, number>} wins number of wins per player mark
 * @property {number} draws
 */

// Keeps win/draw counts per game mode (e.g. two players vs. playing the computer, which should
// not be mixed). Saving and loading is delegated to an injected store, so the statistics do not
// depend on where they are kept (Dependency Inversion).
export class GameStatistics {
  #store;
  /** @type {Record<string, Tally>} */
  #tallies;

  /**
   * @param {Object} store
   * @param {() => Record<string, Tally> | null} store.load returns the saved tallies, if any
   * @param {(tallies: Record<string, Tally>) => void} store.save
   */
  constructor(store) {
    if (typeof store?.load !== "function" || typeof store?.save !== "function") {
      throw new TypeError("GameStatistics requires a store implementing load() and save(tallies)");
    }
    this.#store = store;
    this.#tallies = store.load() ?? {};
  }

  /** @returns {Tally} a copy of the results recorded for the mode */
  getTally(mode) {
    const tally = this.#tallies[mode];
    return { wins: { ...tally?.wins }, draws: tally?.draws ?? 0 };
  }

  /** Counts a finished game and saves the updated statistics. */
  record(mode, { status, winner }) {
    const tally = this.getTally(mode);

    if (status === GAME_STATUS.WIN) {
      tally.wins[winner] = (tally.wins[winner] ?? 0) + 1;
    } else if (status === GAME_STATUS.DRAW) {
      tally.draws += 1;
    } else {
      throw new Error("Only a finished game can be recorded");
    }

    this.#tallies = { ...this.#tallies, [mode]: tally };
    this.#store.save(this.#tallies);
  }

  /** Forgets the results of every mode. */
  clear() {
    this.#tallies = {};
    this.#store.save(this.#tallies);
  }
}
