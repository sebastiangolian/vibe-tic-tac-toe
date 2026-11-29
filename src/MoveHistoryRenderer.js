import { cellPosition } from "./cellPosition.js";

// Draws the moves of the current game as a numbered list ("X — row 1, column 2"), oldest first.
// Shows a separate placeholder element while no move has been played yet.
export class MoveHistoryRenderer {
  #listElement;
  #emptyElement;

  /**
   * @param {HTMLOListElement} listElement
   * @param {HTMLElement} emptyElement shown instead of the list while there are no moves
   */
  constructor(listElement, emptyElement) {
    this.#listElement = listElement;
    this.#emptyElement = emptyElement;
  }

  /** @param {ReadonlyArray<import("./GameEngine.js").Move>} moves */
  render(moves) {
    const items = moves.map(({ cellIndex, mark }) => {
      const { row, column } = cellPosition(cellIndex);
      const item = document.createElement("li");
      item.textContent = `${mark} — row ${row}, column ${column}`;
      return item;
    });

    this.#listElement.replaceChildren(...items);
    this.#listElement.hidden = moves.length === 0;
    this.#emptyElement.hidden = moves.length > 0;
  }
}
