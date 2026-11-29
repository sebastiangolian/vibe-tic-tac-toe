import { test, expect } from "@playwright/test";
import {
  cell,
  controlComputer,
  expectStatistics,
  letComputerMove,
  playCells,
  selectOpponent,
} from "./helpers.js";

const X_WINS = [0, 3, 1, 4, 2];
const DRAW = [0, 1, 2, 4, 3, 5, 7, 6, 8];

test.beforeEach(async ({ page }) => {
  await controlComputer(page);
  await page.goto("/");
});

/** Beats the easy computer (it takes the first free cell) on the anti-diagonal. */
async function beatEasyComputer(page) {
  for (const index of [2, 4]) {
    await cell(page, index).click();
    await letComputerMove(page);
  }
  await cell(page, 6).click();
  await expect(page.locator("#status")).toHaveText("You win!");
}

test("wins and draws are counted per mode and survive a reload", async ({ page }) => {
  await expect(page.locator("#statistics-mode")).toHaveText("Two players");
  await expectStatistics(page, [
    ["X wins", 0],
    ["O wins", 0],
    ["Draws", 0],
  ]);

  await playCells(page, X_WINS);
  await page.locator("#reset-button").click();
  await playCells(page, DRAW);

  await expectStatistics(page, [
    ["X wins", 1],
    ["O wins", 0],
    ["Draws", 1],
  ]);

  // Each computer difficulty has its own tally.
  await selectOpponent(page, "computer-easy");
  await expect(page.locator("#statistics-mode")).toHaveText("Against the computer (easy)");
  await expectStatistics(page, [
    ["You", 0],
    ["Computer", 0],
    ["Draws", 0],
  ]);

  await beatEasyComputer(page);
  await expectStatistics(page, [
    ["You", 1],
    ["Computer", 0],
    ["Draws", 0],
  ]);

  await selectOpponent(page, "computer-hard");
  await expect(page.locator("#statistics-mode")).toHaveText("Against the computer (hard)");
  await expectStatistics(page, [
    ["You", 0],
    ["Computer", 0],
    ["Draws", 0],
  ]);

  await page.reload();

  await expect(page.locator("#mode-select")).toHaveValue("two-players");
  await expectStatistics(page, [
    ["X wins", 1],
    ["O wins", 0],
    ["Draws", 1],
  ]);
  await selectOpponent(page, "computer-easy");
  await expectStatistics(page, [
    ["You", 1],
    ["Computer", 0],
    ["Draws", 0],
  ]);
});

test("Reset statistics clears every mode, also after a reload", async ({ page }) => {
  await playCells(page, X_WINS);
  await selectOpponent(page, "computer-easy");
  await beatEasyComputer(page);

  await page.locator("#clear-statistics-button").click();

  await expectStatistics(page, [
    ["You", 0],
    ["Computer", 0],
    ["Draws", 0],
  ]);
  await selectOpponent(page, "two-players");
  await expectStatistics(page, [
    ["X wins", 0],
    ["O wins", 0],
    ["Draws", 0],
  ]);

  await page.reload();

  await expectStatistics(page, [
    ["X wins", 0],
    ["O wins", 0],
    ["Draws", 0],
  ]);
});
