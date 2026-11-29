// Moves keyboard focus between board cells, following the WAI-ARIA grid pattern with a roving
// tabindex: the board is a single Tab stop, and inside it
// - the arrow keys move one cell up, down, left or right (stopping at the edges),
// - Home / End move to the first / last cell of the current row,
// - Ctrl+Home / Ctrl+End move to the first / last cell of the board.
// Placing a mark is left to the cells themselves: they are native <button>s, so Enter and Space
// trigger the same click that InputHandler already listens to.
//
// Reads the grid structure from the DOM (role="row" elements holding [data-index] cells), so it
// depends on neither the game rules nor the renderer (Single Responsibility).
export class BoardKeyboardNavigation {
  #boardElement;

  constructor(boardElement) {
    this.#boardElement = boardElement;
    this.#boardElement.addEventListener("keydown", this.#handleKeyDown);
    // Clicks and programmatic focus move the tab stop too, so Tab always returns to the cell
    // that was used last.
    this.#boardElement.addEventListener("focusin", this.#handleFocusIn);
  }

  #handleFocusIn = (event) => {
    const cell = this.#cellFrom(event.target);
    if (cell) {
      this.#makeTabStop(cell);
    }
  };

  #handleKeyDown = (event) => {
    if (event.altKey || event.metaKey || event.shiftKey) {
      return;
    }

    const cell = this.#cellFrom(event.target);
    if (!cell) {
      return;
    }

    const grid = this.#readGrid();
    const row = grid.findIndex((cells) => cells.includes(cell));
    const column = grid[row].indexOf(cell);
    const target = BoardKeyboardNavigation.#findTarget(grid, row, column, event);
    if (!target) {
      return;
    }

    // Also for a move into the edge (target === cell), so the arrow keys never scroll the page.
    event.preventDefault();
    this.#makeTabStop(target);
    target.focus();
  };

  static #findTarget(grid, row, column, { key, ctrlKey }) {
    const lastRow = grid.length - 1;
    const lastColumn = grid[row].length - 1;

    if (ctrlKey) {
      if (key === "Home") {
        return grid[0][0];
      }
      if (key === "End") {
        return grid[lastRow][grid[lastRow].length - 1];
      }
      return null;
    }

    switch (key) {
      case "ArrowUp":
        return grid[Math.max(row - 1, 0)][column] ?? null;
      case "ArrowDown":
        return grid[Math.min(row + 1, lastRow)][column] ?? null;
      case "ArrowLeft":
        return grid[row][Math.max(column - 1, 0)];
      case "ArrowRight":
        return grid[row][Math.min(column + 1, lastColumn)];
      case "Home":
        return grid[row][0];
      case "End":
        return grid[row][lastColumn];
      default:
        return null;
    }
  }

  #makeTabStop(activeCell) {
    for (const cell of this.#boardElement.querySelectorAll("[data-index]")) {
      cell.tabIndex = cell === activeCell ? 0 : -1;
    }
  }

  #readGrid() {
    return [...this.#boardElement.querySelectorAll('[role="row"]')].map((row) => [
      ...row.querySelectorAll("[data-index]"),
    ]);
  }

  #cellFrom(target) {
    const cell = target instanceof Element ? target.closest("[data-index]") : null;
    return cell && this.#boardElement.contains(cell) && cell.closest('[role="row"]') ? cell : null;
  }
}
