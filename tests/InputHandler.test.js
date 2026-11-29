// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from "vitest";

import { InputHandler } from "../src/InputHandler.js";

// Mirrors the markup produced by DomRenderer: a board of buttons tagged with data-index.
const createBoardElement = () => {
  const boardElement = document.createElement("div");
  for (let index = 0; index < 9; index += 1) {
    const cell = document.createElement("button");
    cell.dataset.index = String(index);
    boardElement.appendChild(cell);
  }
  document.body.appendChild(boardElement);
  return boardElement;
};

const cellAt = (boardElement, index) => boardElement.querySelector(`[data-index="${index}"]`);

describe("InputHandler", () => {
  let boardElement;
  let onCellSelected;
  // Exceptions thrown inside event listeners never reach the code that dispatched the click;
  // jsdom reports them as "error" events on window instead, so collect them here.
  let listenerErrors;

  const collectListenerError = (event) => {
    listenerErrors.push(event.error);
    event.preventDefault();
  };

  beforeEach(() => {
    document.body.innerHTML = "";
    listenerErrors = [];
    window.addEventListener("error", collectListenerError);
    boardElement = createBoardElement();
    onCellSelected = vi.fn();
    new InputHandler(boardElement, onCellSelected);

    return () => window.removeEventListener("error", collectListenerError);
  });

  describe("cell click", () => {
    it.each([0, 4, 8])("reports cell %i as a number", (index) => {
      cellAt(boardElement, index).click();

      expect(onCellSelected).toHaveBeenCalledOnce();
      expect(onCellSelected).toHaveBeenCalledWith(index);
      expect(listenerErrors).toEqual([]);
    });

    it("reports a click on an element nested inside a cell", () => {
      const icon = document.createElement("span");
      cellAt(boardElement, 5).appendChild(icon);

      icon.click();

      expect(onCellSelected).toHaveBeenCalledWith(5);
    });

    it("reports every click in order", () => {
      cellAt(boardElement, 0).click();
      cellAt(boardElement, 4).click();

      expect(onCellSelected.mock.calls).toEqual([[0], [4]]);
    });

    it("keeps working after the cells are re-rendered", () => {
      boardElement.innerHTML = "";
      const cell = document.createElement("button");
      cell.dataset.index = "7";
      boardElement.appendChild(cell);

      cell.click();

      expect(onCellSelected).toHaveBeenCalledWith(7);
    });
  });

  describe("click outside a cell", () => {
    it("ignores a click on the board itself, between the cells", () => {
      boardElement.click();

      expect(onCellSelected).not.toHaveBeenCalled();
      expect(listenerErrors).toEqual([]);
    });

    it("ignores a click on a non-cell element inside the board", () => {
      const decoration = document.createElement("div");
      boardElement.appendChild(decoration);

      decoration.click();

      expect(onCellSelected).not.toHaveBeenCalled();
      expect(listenerErrors).toEqual([]);
    });

    it("ignores a click outside the board", () => {
      const outside = document.createElement("button");
      outside.dataset.index = "3";
      document.body.appendChild(outside);

      outside.click();

      expect(onCellSelected).not.toHaveBeenCalled();
      expect(listenerErrors).toEqual([]);
    });
  });
});
