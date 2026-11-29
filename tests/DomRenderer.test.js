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

    it("shows marks and disables occupied cells only", () => {
      const cells = ["X", null, "O", null, "X", null, null, null, null];

      renderer.render(cells, "O's turn");

      renderedCells().forEach((cell, index) => {
        expect(cell.textContent).toBe(cells[index] ?? "");
        expect(cell.disabled).toBe(cells[index] !== null);
      });
    });

    it("replaces the previous cells instead of appending to them", () => {
      renderer.render(EMPTY_CELLS, "X's turn");
      renderer.render(["X", ...EMPTY_CELLS.slice(1)], "O's turn");

      expect(boardElement.children).toHaveLength(9);
      expect(renderedCells()[0].textContent).toBe("X");
    });

    it("shows the status message", () => {
      renderer.render(EMPTY_CELLS, "X's turn");
      expect(statusElement.textContent).toBe("X's turn");

      renderer.render(EMPTY_CELLS, "It's a draw!");
      expect(statusElement.textContent).toBe("It's a draw!");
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
