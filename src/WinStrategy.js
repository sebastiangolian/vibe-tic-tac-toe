/** Possible values of {@link GameResult.status}. */
export const GAME_STATUS = Object.freeze({
  WIN: "win",
  DRAW: "draw",
  IN_PROGRESS: "in-progress",
});

/**
 * Outcome of the game for the current board state.
 *
 * - `"win"`: `winner` is the winning player's mark (one of the marks placed on the board) and
 *   `line` lists the indices of the cells forming the winning line.
 * - `"draw"` and `"in-progress"`: both `winner` and `line` are `null`.
 *
 * @typedef {Object} GameResult
 * @property {"win" | "draw" | "in-progress"} status
 * @property {string | null} winner
 * @property {number[] | null} line
 */

// Abstraction for win/draw detection. New board sizes or rule sets can provide their own
// implementation without changing anything that depends on this interface (Open/Closed).
export class WinStrategy {
  /**
   * Evaluates the board without modifying it. GameEngine rejects any result that does not
   * follow the {@link GameResult} contract.
   *
   * @param {import("./Board.js").Board} board
   * @returns {GameResult}
   */
  getResult(board) {
    throw new Error("getResult must be implemented by a subclass");
  }
}
