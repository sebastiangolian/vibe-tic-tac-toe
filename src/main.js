import { Board } from "./Board.js";
import { Player } from "./Player.js";
import { ThreeByThreeWinStrategy } from "./ThreeByThreeWinStrategy.js";
import { GameEngine } from "./GameEngine.js";
import { DomRenderer } from "./DomRenderer.js";
import { InputHandler } from "./InputHandler.js";
import { BoardKeyboardNavigation } from "./BoardKeyboardNavigation.js";
import { Translator } from "./Translator.js";
import { LanguageStore } from "./LanguageStore.js";
import { LanguageSwitcher } from "./LanguageSwitcher.js";
import { APP_VERSION } from "./version.js";

const boardElement = document.getElementById("board");
const statusElement = document.getElementById("status");
const winLineElement = document.getElementById("win-line");
const resetButton = document.getElementById("reset-button");
const versionElement = document.getElementById("version");
const languageSelect = document.getElementById("language-select");

const board = new Board();
const players = [new Player("Player X", "X"), new Player("Player O", "O")];
const winStrategy = new ThreeByThreeWinStrategy();
const engine = new GameEngine(board, players, winStrategy);
const translator = new Translator();
const renderer = new DomRenderer(
  boardElement,
  statusElement,
  winLineElement,
  ({ row, column, mark, isWinningCell }) =>
    translator.translate(isWinningCell ? "winningCell" : "cell", {
      row,
      column,
      content: mark ?? translator.translate("emptyCell"),
    })
);

const languageStore = new LanguageStore(getLocalStorage());
const savedLanguage = languageStore.load();
if (translator.supports(savedLanguage)) {
  translator.setLanguage(savedLanguage);
}

const languageSwitcher = new LanguageSwitcher(document, languageSelect, translator, (language) => {
  translator.setLanguage(language);
  languageStore.save(language);
  languageSwitcher.apply();
  update();
});

// Reading window.localStorage itself throws when site data is blocked.
function getLocalStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function describeResult() {
  const { status, winner } = engine.result;

  if (status === "win") {
    return translator.translate("win", { mark: winner });
  }

  if (status === "draw") {
    return translator.translate("draw");
  }

  return translator.translate("turn", { mark: engine.currentPlayer.mark });
}

function update() {
  renderer.render(engine.board.getCells(), describeResult(), engine.result.line);
}

new InputHandler(boardElement, (index) => {
  if (engine.isOver() || !engine.board.isCellEmpty(index)) {
    return;
  }

  engine.playMove(index);
  update();
});

new BoardKeyboardNavigation(boardElement);

resetButton.addEventListener("click", () => {
  engine.reset();
  update();
});

versionElement.textContent = `v${APP_VERSION}`;
languageSwitcher.apply();
update();
