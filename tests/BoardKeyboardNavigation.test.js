// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";

import { BoardKeyboardNavigation } from "../src/BoardKeyboardNavigation.js";
import { DomRenderer } from "../src/DomRenderer.js";

// Layout of the cell indices on the board:
// 0 1 2
// 3 4 5
// 6 7 8
describe("BoardKeyboardNavigation", () => {
  let boardElement;

  const cellAt = (index) => boardElement.querySelector(`[data-index="${index}"]`);
  const focusedIndex = () => Number(document.activeElement.dataset.index);
  const tabStops = () =>
    [...boardElement.querySelectorAll("[data-index]")]
      .filter((cell) => cell.tabIndex === 0)
      .map((cell) => Number(cell.dataset.index));

  const press = (key, options = {}) => {
    const init = { key, bubbles: true, cancelable: true, ...options };
    const event = new KeyboardEvent("keydown", init);
    document.activeElement.dispatchEvent(event);
    return event;
  };

  beforeEach(() => {
    document.body.innerHTML = "";
    boardElement = document.createElement("div");
    boardElement.setAttribute("role", "grid");
    document.body.appendChild(boardElement);

    // Uses the real renderer, so the tests run against the markup the game actually produces.
    const renderer = new DomRenderer(
      boardElement,
      document.createElement("p"),
      document.createElement("div")
    );
    renderer.render(["X", null, null, null, "O", null, null, null, null], "X's turn");
    new BoardKeyboardNavigation(boardElement);
  });

  describe("arrow keys", () => {
    it.each([
      { key: "ArrowUp", from: 4, to: 1 },
      { key: "ArrowDown", from: 4, to: 7 },
      { key: "ArrowLeft", from: 4, to: 3 },
      { key: "ArrowRight", from: 4, to: 5 },
    ])("$key moves from cell $from to cell $to", ({ key, from, to }) => {
      cellAt(from).focus();

      const event = press(key);

      expect(focusedIndex()).toBe(to);
      expect(event.defaultPrevented).toBe(true);
    });

    it.each([
      { key: "ArrowUp", from: 1 },
      { key: "ArrowDown", from: 7 },
      { key: "ArrowLeft", from: 3 },
      { key: "ArrowRight", from: 5 },
    ])("$key stops at the edge of the board (cell $from)", ({ key, from }) => {
      cellAt(from).focus();

      const event = press(key);

      expect(focusedIndex()).toBe(from);
      // Still consumed, so the key does not scroll the page instead.
      expect(event.defaultPrevented).toBe(true);
    });

    it("moves onto played cells as well", () => {
      cellAt(1).focus();

      press("ArrowLeft");

      expect(focusedIndex()).toBe(0);
      expect(cellAt(0).getAttribute("aria-disabled")).toBe("true");
    });

    it("can reach every cell from the first one", () => {
      cellAt(0).focus();
      const visited = [focusedIndex()];

      const keys = ["ArrowRight", "ArrowRight", "ArrowDown", "ArrowLeft", "ArrowLeft", "ArrowDown"];
      for (const key of [...keys, "ArrowRight", "ArrowRight"]) {
        press(key);
        visited.push(focusedIndex());
      }

      expect(visited).toEqual([0, 1, 2, 5, 4, 3, 6, 7, 8]);
    });
  });

  describe("Home and End", () => {
    it.each([
      { key: "Home", from: 5, to: 3 },
      { key: "End", from: 3, to: 5 },
      { key: "Home", from: 8, to: 6 },
      { key: "End", from: 0, to: 2 },
    ])("$key moves from cell $from to cell $to", ({ key, from, to }) => {
      cellAt(from).focus();

      press(key);

      expect(focusedIndex()).toBe(to);
    });

    it.each([
      { key: "Home", from: 7, to: 0 },
      { key: "End", from: 1, to: 8 },
    ])("Ctrl+$key moves from cell $from to cell $to", ({ key, from, to }) => {
      cellAt(from).focus();

      press(key, { ctrlKey: true });

      expect(focusedIndex()).toBe(to);
    });
  });

  describe("roving tabindex", () => {
    it("keeps exactly one tab stop, on the focused cell", () => {
      expect(tabStops()).toEqual([0]);

      cellAt(0).focus();
      press("ArrowDown");
      press("ArrowRight");

      expect(tabStops()).toEqual([4]);
    });

    it("moves the tab stop to a cell focused by other means, such as a click", () => {
      cellAt(6).focus();

      expect(tabStops()).toEqual([6]);
    });
  });

  describe("ignored input", () => {
    it.each(["Enter", " ", "Tab", "a", "PageDown"])("leaves %j to the browser", (key) => {
      cellAt(4).focus();

      const event = press(key);

      expect(focusedIndex()).toBe(4);
      expect(event.defaultPrevented).toBe(false);
    });

    it.each([{ shiftKey: true }, { altKey: true }, { metaKey: true }, { ctrlKey: true }])(
      "leaves an arrow key with modifiers %o to the browser",
      (modifiers) => {
        cellAt(4).focus();

        const event = press("ArrowRight", modifiers);

        expect(focusedIndex()).toBe(4);
        expect(event.defaultPrevented).toBe(false);
      }
    );

    it("ignores keys pressed on an element inside the board that is not a cell", () => {
      const extra = document.createElement("button");
      boardElement.appendChild(extra);
      extra.focus();

      const event = press("ArrowRight");

      expect(document.activeElement).toBe(extra);
      expect(event.defaultPrevented).toBe(false);
      expect(tabStops()).toEqual([0]);
    });
  });
});
