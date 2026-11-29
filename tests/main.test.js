// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Loads the real page markup and composition root, so the wiring between the DOM and the game
// modules is covered too.
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PAGE = readFileSync(join(ROOT, "index.html"), "utf8");
const STATISTICS_KEY = "vibe-tic-tac-toe:statistics";

const $ = (selector) => document.querySelector(selector);
const cell = (index) => $(`[data-index="${index}"]`);
const cellTexts = () =>
  [...document.querySelectorAll(".cell")].map((c) => c.textContent || ".").join("");
const historyTexts = () =>
  [...document.querySelectorAll("#move-history li")].map((item) => item.textContent);
const statistics = () =>
  Object.fromEntries(
    [...document.querySelectorAll("#statistics div")].map((group) => [
      group.querySelector("dt").textContent,
      Number(group.querySelector("dd").textContent),
    ])
  );
const selectMode = (mode) => {
  $("#mode-select").value = mode;
  $("#mode-select").dispatchEvent(new Event("change"));
};

const loadGame = async () => {
  document.documentElement.innerHTML = new DOMParser()
    .parseFromString(PAGE, "text/html")
    .documentElement.innerHTML;
  vi.resetModules();
  await import("../src/main.js");
};

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("main (composition root)", () => {
  it("renders an empty game in two-player mode", async () => {
    await loadGame();

    expect(cellTexts()).toBe(".........");
    expect($("#status").textContent).toBe("X's turn");
    expect($("#move-history").hidden).toBe(true);
    expect($("#move-history-empty").hidden).toBe(false);
    expect($("#undo-button").getAttribute("aria-disabled")).toBe("true");
    expect(statistics()).toEqual({ "X wins": 0, "O wins": 0, Draws: 0 });
  });

  it("shows the move history and undoes the last move", async () => {
    await loadGame();

    cell(4).click();
    cell(0).click();

    expect(historyTexts()).toEqual(["X — row 2, column 2", "O — row 1, column 1"]);
    expect($("#undo-button").getAttribute("aria-disabled")).toBe("false");

    $("#undo-button").click();

    expect(cellTexts()).toBe("....X....");
    expect(historyTexts()).toEqual(["X — row 2, column 2"]);
    expect($("#status").textContent).toBe("O's turn");
  });

  it("counts a win and keeps it in localStorage across page loads", async () => {
    await loadGame();
    [0, 3, 1, 4, 2].forEach((index) => cell(index).click());

    expect($("#status").textContent).toBe("X wins!");
    expect($("#undo-button").getAttribute("aria-disabled")).toBe("true");
    expect(statistics()).toEqual({ "X wins": 1, "O wins": 0, Draws: 0 });
    expect(JSON.parse(localStorage.getItem(STATISTICS_KEY))).toEqual({
      "two-players": { wins: { X: 1 }, draws: 0 },
    });

    await loadGame();

    expect(statistics()).toEqual({ "X wins": 1, "O wins": 0, Draws: 0 });
  });

  it("resets the statistics", async () => {
    const saved = { "two-players": { wins: { O: 2 }, draws: 1 } };
    localStorage.setItem(STATISTICS_KEY, JSON.stringify(saved));
    await loadGame();

    $("#clear-statistics-button").click();

    expect(statistics()).toEqual({ "X wins": 0, "O wins": 0, Draws: 0 });
    expect(localStorage.getItem(STATISTICS_KEY)).toBe("{}");
  });

  it("plays against the hard computer, which takes the centre", async () => {
    await loadGame();
    selectMode("computer-hard");

    expect($("#statistics-mode").textContent).toBe("Against the computer (hard)");
    expect(statistics()).toEqual({ You: 0, Computer: 0, Draws: 0 });

    cell(0).click();
    expect($("#status").textContent).toBe("The computer is thinking…");
    cell(8).click();
    expect(cellTexts()).toBe("X........");

    vi.runAllTimers();

    expect(cellTexts()).toBe("X...O....");
    expect($("#status").textContent).toBe("The computer played row 2, column 2. Your turn (X)");

    $("#undo-button").click();

    expect(cellTexts()).toBe(".........");
    expect($("#status").textContent).toBe("Your turn (X)");
  });
});
