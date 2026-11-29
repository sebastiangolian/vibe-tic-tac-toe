import { test, expect } from "@playwright/test";
import { cell, controlComputer, expectBoard, letComputerMove, selectOpponent } from "./helpers.js";

/** Moves focus from the top of the page to the board with Tab. */
async function tabToBoard(page) {
  await page.keyboard.press("Tab");
  await expect(page.locator("#language-select")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator("#mode-select")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(cell(page, 0)).toBeFocused();
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("the board is a single Tab stop navigated with arrows, Home and End", async ({ page }) => {
  await tabToBoard(page);

  const steps = [
    ["ArrowLeft", 0], // stops at the edge
    ["ArrowUp", 0],
    ["ArrowRight", 1],
    ["ArrowDown", 4],
    ["End", 5],
    ["Home", 3],
    ["ArrowDown", 6],
    ["ArrowDown", 6],
    ["Control+Home", 0],
    ["Control+End", 8],
  ];
  for (const [key, expectedIndex] of steps) {
    await page.keyboard.press(key);
    await expect(cell(page, expectedIndex), `after ${key}`).toBeFocused();
  }

  // Roving tabindex: only the focused cell is in the Tab order.
  await expect(page.locator('#board [tabindex="0"]')).toHaveCount(1);
  await expect(cell(page, 8)).toHaveAttribute("tabindex", "0");
});

test("Enter and Space place marks and keep focus on the played cell", async ({ page }) => {
  const status = page.getByRole("status");
  await expect(status).toHaveAttribute("aria-live", "polite");
  await expect(status).toHaveText("X's turn");

  await tabToBoard(page);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");

  await expect(cell(page, 4)).toHaveText("X");
  await expect(cell(page, 4)).toBeFocused();
  await expect(status).toHaveText("O's turn");

  await page.keyboard.press("Control+Home");
  await page.keyboard.press(" ");

  await expect(cell(page, 0)).toHaveText("O");
  await expect(cell(page, 0)).toBeFocused();
  await expect(status).toHaveText("X's turn");

  // A played cell stays focusable and announced, but cannot be played again.
  await page.keyboard.press("Enter");
  await expect(cell(page, 0)).toHaveText("O");
  await expect(cell(page, 0)).toHaveAttribute("aria-disabled", "true");
  await expect(cell(page, 0)).toHaveAttribute("aria-label", "Row 1, column 1, O");
});

test("Tab leaves the board and Shift+Tab returns to the last used cell", async ({ page }) => {
  await tabToBoard(page);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");

  await page.keyboard.press("Tab");
  await expect(page.locator("#undo-button")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator("#reset-button")).toBeFocused();

  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(cell(page, 2)).toBeFocused();

  // Undo from the keyboard keeps focus on the button even when nothing is left to undo.
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expectBoard(page, ["   ", "   ", "   "]);
  await expect(page.locator("#undo-button")).toBeFocused();
  await expect(page.locator("#undo-button")).toHaveAttribute("aria-disabled", "true");
});

test("the computer's reply is announced and focus stays on the player's cell", async ({ page }) => {
  await controlComputer(page);
  await page.reload();
  await selectOpponent(page, "computer-easy");

  const status = page.getByRole("status");
  await cell(page, 4).focus();
  await page.keyboard.press("Enter");
  await expect(status).toHaveText("The computer is thinking…");

  await letComputerMove(page);

  await expect(status).toHaveText("The computer played row 1, column 1. Your turn (X)");
  await expect(cell(page, 4)).toBeFocused();
});
