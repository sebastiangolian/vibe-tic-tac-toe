import { cellPosition } from "./cellPosition.js";

/**
 * Describes one move of the history.
 * @callback MoveFormatter
 * @param {{ mark: string, row: number, column: number }} move the mark and the 1-based row and
 *   column of the cell it was placed in
 * @returns {string}
 */

/** @type {MoveFormatter} */
function describeMoveInEnglish({ mark, row, column }) {
  return `${mark} — row ${row}, column ${column}`;
}

// Draws the moves of the current game as a numbered list ("X — row 1, column 2"), oldest first.
// Shows a separate placeholder element while no move has been played yet.
export class MoveHistoryRenderer {
  #listElement;
  #emptyElement;
  #formatMove;

  /**
   * @param {HTMLOListElement} listElement
   * @param {HTMLElement} emptyElement shown instead of the list while there are no moves
   * @param {MoveFormatter} [formatMove] builds each item's text, e.g. in the player's language;
   *   English by default
   */
  constructor(listElement, emptyElement, formatMove = describeMoveInEnglish) {
    this.#listElement = listElement;
    this.#emptyElement = emptyElement;
    this.#formatMove = formatMove;
  }

  /** @param {ReadonlyArray<import("./GameEngine.js").Move>} moves */
  render(moves) {
    const items = moves.map(({ cellIndex, mark }) => {
      const item = document.createElement("li");
      item.textContent = this.#formatMove({ mark, ...cellPosition(cellIndex) });
      return item;
    });

    this.#listElement.replaceChildren(...items);
    this.#listElement.hidden = moves.length === 0;
    this.#emptyElement.hidden = moves.length > 0;
  }
}
