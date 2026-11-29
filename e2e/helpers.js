import { expect } from "@playwright/test";

// Delay before the computer replies (DEFAULT_COMPUTER_DELAY_MS in src/GameController.js).
export const COMPUTER_DELAY_MS = 400;

/** The board cell at the given index (0–8, row by row). */
export function cell(page, index) {
  return page.locator(`#board [data-index="${index}"]`);
}

/**
 * Clicks a cell marked as unavailable (aria-disabled). Playwright refuses to click such elements
 * by default, but a real user still can, and the game must ignore it.
 */
export async function clickUnavailableCell(page, index) {
  await cell(page, index).click({ force: true });
}

/** Clicks the given cells in order. */
export async function playCells(page, indices) {
  for (const index of indices) {
    await cell(page, index).click();
  }
}

/** Asserts the marks on the board, row by row; " " stands for an empty cell. */
export async function expectBoard(page, rows) {
  const expected = rows.join("").split("").map((mark) => (mark === " " ? "" : mark));
  await expect(page.locator("#board [data-index]")).toHaveText(expected);
}

/** Asserts the statistics panel as an ordered list of [label, value] pairs. */
export async function expectStatistics(page, entries) {
  await expect(page.locator("#statistics dt")).toHaveText(entries.map(([label]) => label));
  await expect(page.locator("#statistics dd")).toHaveText(entries.map(([, value]) => String(value)));
}

/**
 * Makes the computer opponent deterministic. Must be called before page.goto():
 * - installs Playwright's fake clock and pauses it, so the computer's delayed reply only happens
 *   when a test advances time with page.clock.runFor() — no arbitrary sleeps;
 * - replaces Math.random with a constant, so the easy (random) opponent always takes the first
 *   free cell.
 */
export async function controlComputer(page) {
  const start = new Date("2026-01-01T12:00:00Z");
  await page.clock.install({ time: start });
  // Without pausing, the fake clock keeps ticking in real time.
  await page.clock.pauseAt(new Date(start.getTime() + 1000));
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
}

/** Lets the computer's pending reply happen. */
export async function letComputerMove(page) {
  await page.clock.runFor(COMPUTER_DELAY_MS);
}

export async function selectOpponent(page, mode) {
  await page.locator("#mode-select").selectOption(mode);
}

export async function selectLanguage(page, language) {
  await page.locator("#language-select").selectOption(language);
}
