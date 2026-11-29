import { Renderer } from "./Renderer.js";

// Number of rows and columns of the board layout this renderer draws.
const GRID_SIZE = 3;

// Maps a winning line (three cell indices, as produced by ThreeByThreeWinStrategy) to the
// modifier class that positions the win-line overlay for a standard 3x3 grid layout.
const WIN_LINE_CLASS_BY_KEY = {
  "0,1,2": "win-line--row-0",
  "3,4,5": "win-line--row-1",
  "6,7,8": "win-line--row-2",
  "0,3,6": "win-line--col-0",
  "1,4,7": "win-line--col-1",
  "2,5,8": "win-line--col-2",
  "0,4,8": "win-line--diag-main",
  "2,4,6": "win-line--diag-anti",
};

/**
 * Describes one cell for assistive technologies.
 * @callback CellLabelFormatter
 * @param {{ row: number, column: number, mark: string | null, isWinningCell: boolean }} cell
 *   1-based row and column, the cell's mark (null when empty) and whether it is on the winning line
 * @returns {string}
 */

/** @type {CellLabelFormatter} */
function describeCellInEnglish({ row, column, mark, isWinningCell }) {
  const content = mark ?? "empty";
  const suffix = isWinningCell ? ", winning line" : "";

  return `Row ${row}, column ${column}, ${content}${suffix}`;
}

// Draws board cells, the status message and the winning-line overlay into the DOM.
// Knows nothing about game rules beyond the 3x3 layout it renders.
//
// The board is exposed to assistive technologies as an ARIA grid: the board element
// (role="grid" in index.html) holds one role="row" element per row, each holding three
// role="gridcell" buttons. Cells are created once and then updated in place, so keyboard focus
// is never lost when the board re-renders after a move.
export class DomRenderer extends Renderer {
  #boardElement;
  #statusElement;
  #winLineElement;
  #formatCellLabel;
  /** @type {HTMLButtonElement[]} */
  #cellElements = [];

  /**
   * @param {HTMLElement} boardElement
   * @param {HTMLElement} statusElement
   * @param {HTMLElement} winLineElement
   * @param {CellLabelFormatter} [formatCellLabel] builds each cell's aria-label, e.g. in the
   *   player's language; English by default
   */
  constructor(boardElement, statusElement, winLineElement, formatCellLabel = describeCellInEnglish) {
    super();
    this.#boardElement = boardElement;
    this.#statusElement = statusElement;
    this.#winLineElement = winLineElement;
    this.#formatCellLabel = formatCellLabel;
  }

  render(cells, statusMessage, winningLine = null) {
    this.#renderBoard(cells, winningLine);
    this.#renderWinLine(winningLine);
    this.#renderStatus(statusMessage);
  }

  #renderBoard(cells, winningLine) {
    if (cells.length !== GRID_SIZE * GRID_SIZE) {
      throw new RangeError(`Expected ${GRID_SIZE * GRID_SIZE} cells, got ${cells.length}`);
    }
    if (this.#cellElements.length === 0) {
      this.#createCells();
    }

    // A winning line ends the game, so the cells that are still empty cannot be played either.
    const isGameWon = Array.isArray(winningLine);

    cells.forEach((mark, index) => {
      const cell = this.#cellElements[index];
      const isWinningCell = isGameWon && winningLine.includes(index);

      cell.textContent = mark ?? "";
      cell.setAttribute(
        "aria-label",
        this.#formatCellLabel({
          row: Math.floor(index / GRID_SIZE) + 1,
          column: (index % GRID_SIZE) + 1,
          mark,
          isWinningCell,
        })
      );
      // aria-disabled instead of the `disabled` property: a disabled button drops keyboard focus
      // and leaves the arrow-key navigation, while this keeps every cell reachable and announced.
      cell.setAttribute("aria-disabled", String(mark !== null || isGameWon));
    });
  }

  #createCells() {
    const rows = [];

    for (let row = 0; row < GRID_SIZE; row += 1) {
      const rowElement = document.createElement("div");
      rowElement.className = "board-row";
      rowElement.setAttribute("role", "row");

      for (let column = 0; column < GRID_SIZE; column += 1) {
        const index = row * GRID_SIZE + column;
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "cell";
        cell.dataset.index = String(index);
        cell.setAttribute("role", "gridcell");
        // Roving tabindex: only one cell is in the Tab order at a time. The first cell starts as
        // that tab stop; BoardKeyboardNavigation moves it as focus moves between cells.
        cell.tabIndex = index === 0 ? 0 : -1;
        rowElement.appendChild(cell);
        this.#cellElements.push(cell);
      }

      rows.push(rowElement);
    }

    this.#boardElement.replaceChildren(...rows);
  }

  #renderWinLine(winningLine) {
    const modifierClass = winningLine ? WIN_LINE_CLASS_BY_KEY[winningLine.join(",")] : null;

    this.#winLineElement.className = "win-line";
    if (modifierClass) {
      this.#winLineElement.classList.add(modifierClass, "is-visible");
    }
  }

  #renderStatus(statusMessage) {
    // The status element is a live region: rewriting it with the same text could make screen
    // readers repeat the announcement, so it is only updated when the message changes.
    if (this.#statusElement.textContent !== statusMessage) {
      this.#statusElement.textContent = statusMessage;
    }
  }
}
