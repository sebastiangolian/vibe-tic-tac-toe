// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";

import { MoveHistoryRenderer } from "../src/MoveHistoryRenderer.js";

describe("MoveHistoryRenderer", () => {
  let listElement;
  let emptyElement;
  let renderer;

  const itemTexts = () => [...listElement.querySelectorAll("li")].map((item) => item.textContent);

  beforeEach(() => {
    listElement = document.createElement("ol");
    emptyElement = document.createElement("p");
    renderer = new MoveHistoryRenderer(listElement, emptyElement);
  });

  it("shows the placeholder instead of an empty list", () => {
    renderer.render([]);

    expect(listElement.hidden).toBe(true);
    expect(emptyElement.hidden).toBe(false);
    expect(itemTexts()).toEqual([]);
  });

  it("lists every move with its mark and position, oldest first", () => {
    renderer.render([
      { cellIndex: 0, mark: "X" },
      { cellIndex: 4, mark: "O" },
      { cellIndex: 5, mark: "X" },
    ]);

    expect(itemTexts()).toEqual([
      "X — row 1, column 1",
      "O — row 2, column 2",
      "X — row 2, column 3",
    ]);
    expect(listElement.hidden).toBe(false);
    expect(emptyElement.hidden).toBe(true);
  });

  it("replaces the previous list on every render, e.g. after an undo", () => {
    renderer.render([
      { cellIndex: 0, mark: "X" },
      { cellIndex: 8, mark: "O" },
    ]);

    renderer.render([{ cellIndex: 0, mark: "X" }]);

    expect(itemTexts()).toEqual(["X — row 1, column 1"]);
  });

  it("builds each item with a custom formatter, e.g. in another language", () => {
    const formatMove = ({ mark, row, column }) => `${mark} — wiersz ${row}, kolumna ${column}`;
    renderer = new MoveHistoryRenderer(listElement, emptyElement, formatMove);

    renderer.render([{ cellIndex: 7, mark: "O" }]);

    expect(itemTexts()).toEqual(["O — wiersz 3, kolumna 2"]);
  });
});
