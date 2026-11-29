import { Board } from "./Board.js";
import { Player } from "./Player.js";
import { ThreeByThreeWinStrategy } from "./ThreeByThreeWinStrategy.js";
import { GAME_STATUS } from "./WinStrategy.js";
import { GameEngine } from "./GameEngine.js";
import { GameController, GAME_MODE } from "./GameController.js";
import { GameStatistics } from "./GameStatistics.js";
import { LocalStorageStatisticsStore } from "./LocalStorageStatisticsStore.js";
import { RandomMoveStrategy } from "./RandomMoveStrategy.js";
import { MinimaxMoveStrategy } from "./MinimaxMoveStrategy.js";
import { DomRenderer } from "./DomRenderer.js";
import { MoveHistoryRenderer } from "./MoveHistoryRenderer.js";
import { StatisticsRenderer } from "./StatisticsRenderer.js";
import { InputHandler } from "./InputHandler.js";
import { BoardKeyboardNavigation } from "./BoardKeyboardNavigation.js";
import { Translator } from "./Translator.js";
import { LanguageStore } from "./LanguageStore.js";
import { LanguageSwitcher } from "./LanguageSwitcher.js";
import { cellPosition } from "./cellPosition.js";
import { APP_VERSION } from "./version.js";

const boardElement = document.getElementById("board");
const statusElement = document.getElementById("status");
const winLineElement = document.getElementById("win-line");
const modeSelect = document.getElementById("mode-select");
const undoButton = document.getElementById("undo-button");
const resetButton = document.getElementById("reset-button");
const historyElement = document.getElementById("move-history");
const historyEmptyElement = document.getElementById("move-history-empty");
const statisticsModeElement = document.getElementById("statistics-mode");
const statisticsElement = document.getElementById("statistics");
const clearStatisticsButton = document.getElementById("clear-statistics-button");
const versionElement = document.getElementById("version");
const languageSelect = document.getElementById("language-select");

// Translation keys of the statistics caption for each mode.
const MODE_LABEL_KEYS = {
  [GAME_MODE.TWO_PLAYERS]: "statisticsModeTwoPlayers",
  [GAME_MODE.COMPUTER_EASY]: "statisticsModeComputerEasy",
  [GAME_MODE.COMPUTER_HARD]: "statisticsModeComputerHard",
};

// Web Storage can be unavailable (e.g. blocked site data) and reading window.localStorage itself
// then throws. The language and statistics then last for this page visit only.
function getLocalStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const storage = getLocalStorage();
const board = new Board();
const humanPlayer = new Player("Player X", "X");
const secondPlayer = new Player("Player O", "O");
const winStrategy = new ThreeByThreeWinStrategy();
const engine = new GameEngine(board, [humanPlayer, secondPlayer], winStrategy);
const statistics = new GameStatistics(new LocalStorageStatisticsStore(storage));
const translator = new Translator();

const boardRenderer = new DomRenderer(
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
const historyRenderer = new MoveHistoryRenderer(historyElement, historyEmptyElement, (move) =>
  translator.translate("move", move)
);
const statisticsRenderer = new StatisticsRenderer(statisticsElement);

const languageStore = new LanguageStore(storage);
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

const controller = new GameController({
  engine,
  statistics,
  computerMark: secondPlayer.mark,
  moveStrategies: {
    [GAME_MODE.COMPUTER_EASY]: new RandomMoveStrategy(),
    [GAME_MODE.COMPUTER_HARD]: new MinimaxMoveStrategy(winStrategy),
  },
  onChange: update,
});

/** Joins the computer's last move, if any, with the given message. */
function withLastComputerMove(message) {
  const lastMove = engine.moves.at(-1);
  if (lastMove?.mark !== controller.computerMark) {
    return message;
  }
  const computerMove = translator.translate("computerPlayed", cellPosition(lastMove.cellIndex));
  return `${computerMove} ${message}`;
}

function describeStatus() {
  const { status, winner } = engine.result;
  const againstComputer = controller.isAgainstComputer();

  if (status === GAME_STATUS.WIN) {
    if (!againstComputer) {
      return translator.translate("win", { mark: winner });
    }
    return winner === controller.computerMark
      ? withLastComputerMove(translator.translate("computerWins"))
      : translator.translate("youWin");
  }

  if (status === GAME_STATUS.DRAW) {
    const draw = translator.translate("draw");
    return againstComputer ? withLastComputerMove(draw) : draw;
  }

  const mark = engine.currentPlayer.mark;

  if (!againstComputer) {
    return translator.translate("turn", { mark });
  }

  return controller.isComputerTurn()
    ? translator.translate("computerThinking")
    : withLastComputerMove(translator.translate("yourTurn", { mark }));
}

function describeStatistics() {
  const { wins, draws } = statistics.getTally(controller.mode);
  const winsOf = (player) => wins[player.mark] ?? 0;
  const drawsEntry = { label: translator.translate("statisticsDraws"), value: draws };

  if (controller.isAgainstComputer()) {
    return [
      { label: translator.translate("statisticsYou"), value: winsOf(humanPlayer) },
      { label: translator.translate("statisticsComputer"), value: winsOf(secondPlayer) },
      drawsEntry,
    ];
  }

  return [humanPlayer, secondPlayer]
    .map((player) => ({
      label: translator.translate("statisticsWins", { mark: player.mark }),
      value: winsOf(player),
    }))
    .concat(drawsEntry);
}

function update() {
  boardRenderer.render(engine.board.getCells(), describeStatus(), engine.result.line);
  historyRenderer.render(engine.moves);
  statisticsModeElement.textContent = translator.translate(MODE_LABEL_KEYS[controller.mode]);
  statisticsRenderer.render(describeStatistics());
  // aria-disabled instead of `disabled`, so the button keeps keyboard focus after the last undo.
  undoButton.setAttribute("aria-disabled", String(!controller.canUndo()));
}

new InputHandler(boardElement, (index) => controller.selectCell(index));
new BoardKeyboardNavigation(boardElement);

modeSelect.value = controller.mode;
modeSelect.addEventListener("change", () => controller.setMode(modeSelect.value));
undoButton.addEventListener("click", () => controller.undo());
resetButton.addEventListener("click", () => controller.newGame());
clearStatisticsButton.addEventListener("click", () => controller.clearStatistics());

versionElement.textContent = `v${APP_VERSION}`;
languageSwitcher.apply();
update();
