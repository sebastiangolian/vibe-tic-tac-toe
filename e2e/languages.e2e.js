import { test, expect } from "@playwright/test";
import {
  cell,
  controlComputer,
  expectBoard,
  expectStatistics,
  letComputerMove,
  playCells,
  selectLanguage,
  selectOpponent,
} from "./helpers.js";

/** Asserts every static control and heading of the page in one language. */
async function expectStaticTexts(page, texts) {
  await expect(page.locator("html")).toHaveAttribute("lang", texts.lang);
  await expect(page).toHaveTitle(texts.title);
  await expect(page.locator("h1")).toHaveText(texts.title);
  await expect(page.locator('label[for="language-select"]')).toHaveText(texts.language);
  await expect(page.locator('label[for="mode-select"]')).toHaveText(texts.opponent);
  await expect(page.locator("#mode-select option")).toHaveText(texts.modes);
  await expect(page.locator("#undo-button")).toHaveText(texts.undo);
  await expect(page.locator("#reset-button")).toHaveText(texts.newGame);
  await expect(page.locator("#history-heading")).toHaveText(texts.movesHeading);
  await expect(page.locator("#statistics-heading")).toHaveText(texts.statisticsHeading);
  await expect(page.locator("#clear-statistics-button")).toHaveText(texts.resetStatistics);
  await expect(page.locator("#board")).toHaveAttribute("aria-label", texts.boardLabel);
  await expect(page.locator("#board-help")).toHaveText(texts.boardHelp);
}

test("switching language mid-game translates every text and keeps the game", async ({ page }) => {
  await page.goto("/");
  await playCells(page, [0, 4]);

  await selectLanguage(page, "pl");

  await expectStaticTexts(page, {
    lang: "pl",
    title: "Kółko i krzyżyk",
    language: "Język",
    opponent: "Przeciwnik",
    modes: ["Dwóch graczy", "Komputer (łatwy)", "Komputer (trudny)"],
    undo: "Cofnij",
    newGame: "Nowa gra",
    movesHeading: "Ruchy",
    statisticsHeading: "Statystyki",
    resetStatistics: "Wyzeruj statystyki",
    boardLabel: "Plansza gry",
    boardHelp: /^Strzałkami przechodzisz między polami/,
  });
  await expectBoard(page, ["X  ", " O ", "   "]);
  await expect(page.locator("#status")).toHaveText("Ruch: X");
  await expect(page.locator("#move-history li")).toHaveText([
    "X — wiersz 1, kolumna 1",
    "O — wiersz 2, kolumna 2",
  ]);
  await expect(page.locator("#statistics-mode")).toHaveText("Dwóch graczy");
  await expectStatistics(page, [
    ["Wygrane X", 0],
    ["Wygrane O", 0],
    ["Remisy", 0],
  ]);
  await expect(cell(page, 0)).toHaveAttribute("aria-label", "Wiersz 1, kolumna 1, X");
  await expect(cell(page, 1)).toHaveAttribute("aria-label", "Wiersz 1, kolumna 2, puste");

  // The game goes on in the new language.
  await playCells(page, [1, 8, 2]);
  await expect(page.locator("#status")).toHaveText("Wygrywa X!");
  await expect(cell(page, 2)).toHaveAttribute(
    "aria-label",
    "Wiersz 1, kolumna 3, X, linia zwycięska"
  );

  await selectLanguage(page, "es");

  await expectStaticTexts(page, {
    lang: "es",
    title: "Tres en raya",
    language: "Idioma",
    opponent: "Rival",
    modes: ["Dos jugadores", "Ordenador (fácil)", "Ordenador (difícil)"],
    undo: "Deshacer",
    newGame: "Nueva partida",
    movesHeading: "Movimientos",
    statisticsHeading: "Estadísticas",
    resetStatistics: "Restablecer estadísticas",
    boardLabel: "Tablero de juego",
    boardHelp: /^Usa las flechas para moverte entre las casillas/,
  });
  await expect(page.locator("#status")).toHaveText("¡Gana X!");
  await expect(page.locator("#move-history li").first()).toHaveText("X — fila 1, columna 1");
  await expectStatistics(page, [
    ["Victorias de X", 1],
    ["Victorias de O", 0],
    ["Empates", 0],
  ]);
  await expect(cell(page, 2)).toHaveAttribute("aria-label", "Fila 1, columna 3, X, línea ganadora");
});

test("the computer's messages and statistics are translated", async ({ page }) => {
  await controlComputer(page);
  await page.goto("/");
  await selectLanguage(page, "pl");
  await selectOpponent(page, "computer-easy");

  await expect(page.locator("#status")).toHaveText("Twój ruch (X)");
  await expect(page.locator("#statistics-mode")).toHaveText("Przeciwko komputerowi (łatwy)");
  await expectStatistics(page, [
    ["Ty", 0],
    ["Komputer", 0],
    ["Remisy", 0],
  ]);

  await cell(page, 4).click();
  await expect(page.locator("#status")).toHaveText("Komputer myśli…");

  // The language can change while the computer is thinking.
  await selectLanguage(page, "es");
  await expect(page.locator("#status")).toHaveText("El ordenador está pensando…");

  await letComputerMove(page);
  await expect(page.locator("#status")).toHaveText(
    "El ordenador jugó en la fila 1, columna 1. Tu turno (X)"
  );
  await expect(page.locator("#statistics-mode")).toHaveText("Contra el ordenador (fácil)");
});

test("the chosen language survives a reload", async ({ page }) => {
  await page.goto("/");
  await selectLanguage(page, "es");
  await expect(page.locator("h1")).toHaveText("Tres en raya");

  await page.reload();

  await expect(page.locator("#language-select")).toHaveValue("es");
  await expect(page.locator("html")).toHaveAttribute("lang", "es");
  await expect(page.locator("h1")).toHaveText("Tres en raya");
  await expect(page.locator("#status")).toHaveText("Turno de X");
  await expect(page.locator("#move-history-empty")).toHaveText("Todavía no hay movimientos.");
  await expect(cell(page, 0)).toHaveAttribute("aria-label", "Fila 1, columna 1, vacía");
});
