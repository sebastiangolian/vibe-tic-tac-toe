// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { StatisticsRenderer } from "../src/StatisticsRenderer.js";

describe("StatisticsRenderer", () => {
  const entriesOf = (listElement) =>
    [...listElement.querySelectorAll("div")].map((group) => [
      group.querySelector("dt").textContent,
      group.querySelector("dd").textContent,
    ]);

  it("renders each entry as a labelled count", () => {
    const listElement = document.createElement("dl");

    new StatisticsRenderer(listElement).render([
      { label: "X wins", value: 3 },
      { label: "O wins", value: 0 },
      { label: "Draws", value: 2 },
    ]);

    expect(entriesOf(listElement)).toEqual([
      ["X wins", "3"],
      ["O wins", "0"],
      ["Draws", "2"],
    ]);
  });

  it("replaces the previous entries", () => {
    const listElement = document.createElement("dl");
    const renderer = new StatisticsRenderer(listElement);
    renderer.render([{ label: "X wins", value: 1 }]);

    renderer.render([{ label: "You", value: 2 }]);

    expect(entriesOf(listElement)).toEqual([["You", "2"]]);
  });
});
