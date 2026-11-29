// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";

import { DomRenderer } from "../src/DomRenderer.js";
import { Renderer } from "../src/Renderer.js";

const EMPTY_CELLS = Array(9).fill(null);

const WIN_LINE_CLASSES = [
  { line: [0, 1, 2], className: "win-line--row-0" },
  { line: [3, 4, 5], className: "win-line--row-1" },
  { line: [6, 7, 8], className: "win-line--row-2" },
  { line: [0, 3, 6], className: "win-line--col-0" },
  { line: [1, 4, 7], className: "win-line--col-1" },
  { line: [2, 5, 8], className: "win-line--col-2" },
  { line: [0, 4, 8], className: "win-line--diag-main" },
  { line: [2, 4, 6], className: "win-line--diag-anti" },
];

describe("DomRenderer", () => {
  let boardElement;
  let statusElement;
  let winLineElement;
  let renderer;

  const renderedCells = () => [...boardElement.querySelectorAll(".cell")];

  beforeEach(() => {
    boardElement = document.createElement("div");
    statusElement = document.createElement("p");
    winLineElement = document.createElement("div");
    winLineElement.className = "win-line";
    renderer = new DomRenderer(boardElement, statusElement, winLineElement);
  });

  it("implements the Renderer abstraction", () => {
    expect(renderer).toBeInstanceOf(Renderer);
  });

  describe("board rendering", () => {
    it("renders one button per cell, tagged with its index", () => {
      renderer.render(EMPTY_CELLS, "X's turn");

      const cells = renderedCells();
      expect(cells).toHaveLength(9);
      cells.forEach((cell, index) => {
        expect(cell.tagName).toBe("BUTTON");
        expect(cell.type).toBe("button");
        expect(cell.dataset.index).toBe(String(index));
      });
    });

    it("shows marks and marks occupied cells only as unavailable", () => {
      const cells = ["X", null, "O", null, "X", null, null, null, null];

      renderer.render(cells, "O's turn");

      renderedCells().forEach((cell, index) => {
        expect(cell.textContent).toBe(cells[index] ?? "");
        expect(cell.getAttribute("aria-disabled")).toBe(String(cells[index] !== null));
        // Never natively disabled, so played cells keep focus and stay keyboard-reachable.
        expect(cell.disabled).toBe(false);
      });
    });

    it("updates the existing cells instead of appending new ones", () => {
      renderer.render(EMPTY_CELLS, "X's turn");
      const cellsBefore = renderedCells();

      renderer.render(["X", ...EMPTY_CELLS.slice(1)], "O's turn");

      expect(renderedCells()).toHaveLength(9);
      renderedCells().forEach((cell, index) => expect(cell).toBe(cellsBefore[index]));
      expect(renderedCells()[0].textContent).toBe("X");
    });

    it("rejects a board that is not 3x3", () => {
      expect(() => renderer.render(Array(4).fill(null), "X's turn")).toThrow(RangeError);
    });

    it("shows the status message", () => {
      renderer.render(EMPTY_CELLS, "X's turn");
      expect(statusElement.textContent).toBe("X's turn");

      renderer.render(EMPTY_CELLS, "It's a draw!");
      expect(statusElement.textContent).toBe("It's a draw!");
    });
  });

  describe("accessibility", () => {
    it("groups the cells into three role=row elements of three gridcells", () => {
      renderer.render(EMPTY_CELLS, "X's turn");

      const rows = [...boardElement.children];
      expect(rows).toHaveLength(3);
      rows.forEach((row, rowIndex) => {
        expect(row.getAttribute("role")).toBe("row");
        const cells = [...row.children];
        expect(cells.map((cell) => cell.dataset.index)).toEqual(
          [0, 1, 2].map((column) => String(rowIndex * 3 + column))
        );
        cells.forEach((cell) => expect(cell.getAttribute("role")).toBe("gridcell"));
      });
    });

    it("labels every cell with its position and content", () => {
      renderer.render(["X", null, null, null, "O", null, null, null, null], "X's turn");

      const labels = renderedCells().map((cell) => cell.getAttribute("aria-label"));
      expect(labels[0]).toBe("Row 1, column 1, X");
      expect(labels[1]).toBe("Row 1, column 2, empty");
      expect(labels[4]).toBe("Row 2, column 2, O");
      expect(labels[8]).toBe("Row 3, column 3, empty");
    });

    it("marks the winning cells and makes every cell unavailable after a win", () => {
      renderer.render(["X", "X", "X", "O", "O", null, null, null, null], "X wins!", [0, 1, 2]);

      const cells = renderedCells();
      expect(cells[0].getAttribute("aria-label")).toBe("Row 1, column 1, X, winning line");
      expect(cells[3].getAttribute("aria-label")).toBe("Row 2, column 1, O");
      cells.forEach((cell) => expect(cell.getAttribute("aria-disabled")).toBe("true"));
    });

    it("builds the cell labels with the given formatter", () => {
      const formatCellLabel = ({ row, column, mark, isWinningCell }) =>
        `${row}/${column}/${mark ?? "-"}/${isWinningCell}`;
      renderer = new DomRenderer(boardElement, statusElement, winLineElement, formatCellLabel);

      renderer.render(["X", "X", "X", "O", "O", null, null, null, null], "X wins!", [0, 1, 2]);

      const labels = renderedCells().map((cell) => cell.getAttribute("aria-label"));
      expect(labels[0]).toBe("1/1/X/true");
      expect(labels[3]).toBe("2/1/O/false");
      expect(labels[8]).toBe("3/3/-/false");
    });

    it("makes the empty cells available again after a reset", () => {
      renderer.render(["X", "X", "X", "O", "O", null, null, null, null], "X wins!", [0, 1, 2]);
      renderer.render(EMPTY_CELLS, "X's turn", null);

      renderedCells().forEach((cell) => {
        expect(cell.getAttribute("aria-disabled")).toBe("false");
        expect(cell.getAttribute("aria-label")).toMatch(/, empty$/);
      });
    });

    it("puts only the first cell in the Tab order initially", () => {
      renderer.render(EMPTY_CELLS, "X's turn");

      expect(renderedCells().map((cell) => cell.tabIndex)).toEqual([0, ...Array(8).fill(-1)]);
    });

    it("keeps the current tab stop across renders", () => {
      renderer.render(EMPTY_CELLS, "X's turn");
      const cells = renderedCells();
      cells[0].tabIndex = -1;
      cells[4].tabIndex = 0;

      renderer.render(["X", ...EMPTY_CELLS.slice(1)], "O's turn");

      expect(cells[4].tabIndex).toBe(0);
      expect(cells[0].tabIndex).toBe(-1);
    });

    it("keeps keyboard focus on the played cell after a move", () => {
      document.body.appendChild(boardElement);
      renderer.render(EMPTY_CELLS, "X's turn");
      const playedCell = renderedCells()[4];
      playedCell.focus();

      renderer.render([null, null, null, null, "X", null, null, null, null], "O's turn");

      expect(document.activeElement).toBe(playedCell);
      boardElement.remove();
    });

    it("leaves the status live region untouched when the message does not change", () => {
      renderer.render(EMPTY_CELLS, "X's turn");
      const textNode = statusElement.firstChild;

      renderer.render(EMPTY_CELLS, "X's turn");

      expect(statusElement.firstChild).toBe(textNode);
    });
  });

  describe("winning-line rendering", () => {
    it.each(WIN_LINE_CLASSES)("shows the $className overlay for line $line", ({ line, className }) => {
      renderer.render(EMPTY_CELLS, "X wins!", line);

      expect([...winLineElement.classList].sort()).toEqual(
        ["win-line", className, "is-visible"].sort()
      );
    });

    it("hides the overlay when there is no winning line", () => {
      renderer.render(EMPTY_CELLS, "X's turn", null);

      expect(winLineElement.className).toBe("win-line");
    });

    it("hides the overlay when the winning line is omitted", () => {
      renderer.render(EMPTY_CELLS, "X's turn");

      expect(winLineElement.className).toBe("win-line");
    });

    it("clears a previous winning line on the next render", () => {
      renderer.render(EMPTY_CELLS, "X wins!", [0, 4, 8]);
      renderer.render(EMPTY_CELLS, "X's turn", null);

      expect(winLineElement.className).toBe("win-line");
    });

    it("replaces a previous winning line with the new one", () => {
      renderer.render(EMPTY_CELLS, "X wins!", [0, 1, 2]);
      renderer.render(EMPTY_CELLS, "O wins!", [2, 5, 8]);

      expect(winLineElement.classList.contains("win-line--row-0")).toBe(false);
      expect(winLineElement.classList.contains("win-line--col-2")).toBe(true);
    });

    it("does not show the overlay for a line it cannot position", () => {
      renderer.render(EMPTY_CELLS, "X wins!", [0, 1, 3]);

      expect(winLineElement.className).toBe("win-line");
    });
  });
});
