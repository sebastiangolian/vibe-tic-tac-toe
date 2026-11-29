import { test, expect } from "@playwright/test";
import { cell, clickUnavailableCell, expectBoard, playCells } from "./helpers.js";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("two players alternate turns until X wins", async ({ page }) => {
  const status = page.locator("#status");

  await expect(status).toHaveText("X's turn");
  await expect(page.locator("#move-history-empty")).toBeVisible();
  await expect(page.locator("#undo-button")).toHaveAttribute("aria-disabled", "true");

  await cell(page, 0).click();
  await expect(cell(page, 0)).toHaveText("X");
  await expect(cell(page, 0)).toHaveAttribute("aria-disabled", "true");
  await expect(status).toHaveText("O's turn");
  await expect(page.locator("#undo-button")).toHaveAttribute("aria-disabled", "false");

  await cell(page, 3).click();
  await expect(status).toHaveText("X's turn");

  await playCells(page, [1, 4, 2]);

  await expectBoard(page, ["XXX", "OO ", "   "]);
  await expect(status).toHaveText("X wins!");
  await expect(page.locator("#win-line")).toHaveClass(/win-line--row-0/);
  await expect(page.locator("#win-line")).toHaveClass(/is-visible/);
  await expect(cell(page, 0)).toHaveAttribute("aria-label", "Row 1, column 1, X, winning line");
  await expect(page.locator("#move-history li")).toHaveText([
    "X — row 1, column 1",
    "O — row 2, column 1",
    "X — row 1, column 2",
    "O — row 2, column 2",
    "X — row 1, column 3",
  ]);

  // The game is over: free cells are unavailable and a finished game cannot be undone.
  await expect(cell(page, 8)).toHaveAttribute("aria-disabled", "true");
  await expect(page.locator("#undo-button")).toHaveAttribute("aria-disabled", "true");
  await clickUnavailableCell(page, 8);
  await expect(cell(page, 8)).toHaveText("");
  await expect(page.locator("#move-history li")).toHaveCount(5);
});

test("a full board without a line is a draw", async ({ page }) => {
  await playCells(page, [0, 1, 2, 4, 3, 5, 7, 6, 8]);

  await expectBoard(page, ["XOX", "XOO", "OXX"]);
  await expect(page.locator("#status")).toHaveText("It's a draw!");
  await expect(page.locator("#win-line")).not.toHaveClass(/is-visible/);
  await expect(page.locator("#move-history li")).toHaveCount(9);
});

test("undo reverts the last move in a two-player game", async ({ page }) => {
  await playCells(page, [0, 4]);
  await page.locator("#undo-button").click();

  await expectBoard(page, ["X  ", "   ", "   "]);
  await expect(page.locator("#status")).toHaveText("O's turn");
  await expect(page.locator("#move-history li")).toHaveText(["X — row 1, column 1"]);
});

test("New Game clears a finished game", async ({ page }) => {
  await playCells(page, [0, 3, 1, 4, 2]);
  await expect(page.locator("#status")).toHaveText("X wins!");

  await page.locator("#reset-button").click();

  await expectBoard(page, ["   ", "   ", "   "]);
  await expect(page.locator("#status")).toHaveText("X's turn");
  await expect(page.locator("#win-line")).not.toHaveClass(/is-visible/);
  await expect(page.locator("#move-history li")).toHaveCount(0);
  await expect(page.locator("#move-history-empty")).toBeVisible();
  await expect(cell(page, 0)).toHaveAttribute("aria-label", "Row 1, column 1, empty");

  await cell(page, 4).click();
  await expect(cell(page, 4)).toHaveText("X");
});
