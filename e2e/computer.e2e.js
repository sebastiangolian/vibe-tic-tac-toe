import { test, expect } from "@playwright/test";
import {
  COMPUTER_DELAY_MS,
  cell,
  controlComputer,
  expectBoard,
  letComputerMove,
  selectOpponent,
} from "./helpers.js";

/** Plays the human's cell and lets the computer reply. */
async function playAgainstComputer(page, index) {
  await cell(page, index).click();
  await expect(page.locator("#status")).toHaveText("The computer is thinking…");
  await letComputerMove(page);
}

test.beforeEach(async ({ page }) => {
  await controlComputer(page);
  await page.goto("/");
});

test.describe("easy computer", () => {
  test.beforeEach(async ({ page }) => {
    await selectOpponent(page, "computer-easy");
    await expect(page.locator("#status")).toHaveText("Your turn (X)");
  });

  test("replies after a delay and ignores clicks while thinking", async ({ page }) => {
    const status = page.locator("#status");

    await cell(page, 4).click();
    await expect(status).toHaveText("The computer is thinking…");

    // Clicks during the computer's turn are ignored.
    await cell(page, 8).click();
    await expect(cell(page, 8)).toHaveText("");
    await expect(page.locator("#move-history li")).toHaveCount(1);

    // The reply only comes once the delay has passed.
    await page.clock.runFor(COMPUTER_DELAY_MS - 1);
    await expectBoard(page, ["   ", " X ", "   "]);
    await page.clock.runFor(1);

    // With Math.random stubbed to 0, the easy computer takes the first free cell.
    await expectBoard(page, ["O  ", " X ", "   "]);
    await expect(status).toHaveText("The computer played row 1, column 1. Your turn (X)");
    await expect(page.locator("#move-history li")).toHaveText([
      "X — row 2, column 2",
      "O — row 1, column 1",
    ]);

    await cell(page, 8).click();
    await expect(cell(page, 8)).toHaveText("X");
  });

  test("undo reverts the computer's reply together with the player's move", async ({ page }) => {
    await playAgainstComputer(page, 4);
    await expectBoard(page, ["O  ", " X ", "   "]);

    await page.locator("#undo-button").click();

    await expectBoard(page, ["   ", "   ", "   "]);
    await expect(page.locator("#status")).toHaveText("Your turn (X)");
    await expect(page.locator("#move-history li")).toHaveCount(0);
    await expect(page.locator("#undo-button")).toHaveAttribute("aria-disabled", "true");
  });

  test("undo while the computer is thinking cancels its reply", async ({ page }) => {
    await cell(page, 4).click();
    await page.locator("#undo-button").click();
    await page.clock.runFor(COMPUTER_DELAY_MS * 5);

    await expectBoard(page, ["   ", "   ", "   "]);
    await expect(page.locator("#status")).toHaveText("Your turn (X)");
  });
});

test.describe("hard computer", () => {
  test.beforeEach(async ({ page }) => {
    await selectOpponent(page, "computer-hard");
  });

  test("takes the centre, blocks a line and wins when given the chance", async ({ page }) => {
    const status = page.locator("#status");

    await playAgainstComputer(page, 0);
    await expectBoard(page, ["X  ", " O ", "   "]);
    await expect(status).toHaveText("The computer played row 2, column 2. Your turn (X)");

    await playAgainstComputer(page, 1);
    await expectBoard(page, ["XXO", " O ", "   "]);

    // Leaves the anti-diagonal open.
    await playAgainstComputer(page, 3);
    await expectBoard(page, ["XXO", "XO ", "O  "]);
    await expect(status).toHaveText("The computer played row 3, column 1. The computer wins!");
    await expect(page.locator("#win-line")).toHaveClass(/win-line--diag-anti/);
  });

  test("cannot be beaten by careful play, which ends in a draw", async ({ page }) => {
    for (const index of [0, 1, 6, 5]) {
      await playAgainstComputer(page, index);
    }
    await cell(page, 8).click();

    await expectBoard(page, ["XXO", "OOX", "XOX"]);
    await expect(page.locator("#status")).toHaveText("It's a draw!");
  });
});
