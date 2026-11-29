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

const MODE_LABELS = {
  [GAME_MODE.TWO_PLAYERS]: "Two players",
  [GAME_MODE.COMPUTER_EASY]: "Against the computer (easy)",
  [GAME_MODE.COMPUTER_HARD]: "Against the computer (hard)",
};

// Web Storage can be unavailable (e.g. blocked site data); the statistics then last for this
// page visit only.
function getLocalStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const board = new Board();
const humanPlayer = new Player("Player X", "X");
const secondPlayer = new Player("Player O", "O");
const winStrategy = new ThreeByThreeWinStrategy();
const engine = new GameEngine(board, [humanPlayer, secondPlayer], winStrategy);
const statistics = new GameStatistics(new LocalStorageStatisticsStore(getLocalStorage()));

const boardRenderer = new DomRenderer(boardElement, statusElement, winLineElement);
const historyRenderer = new MoveHistoryRenderer(historyElement, historyEmptyElement);
const statisticsRenderer = new StatisticsRenderer(statisticsElement);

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

function describeLastComputerMove() {
  const lastMove = engine.moves.at(-1);
  if (lastMove?.mark !== controller.computerMark) {
    return "";
  }
  const { row, column } = cellPosition(lastMove.cellIndex);
  return `The computer played row ${row}, column ${column}. `;
}

function describeStatus() {
  const { status, winner } = engine.result;
  const againstComputer = controller.isAgainstComputer();

  if (status === GAME_STATUS.WIN) {
    if (!againstComputer) {
      return `${winner} wins!`;
    }
    return winner === controller.computerMark
      ? `${describeLastComputerMove()}The computer wins!`
      : "You win!";
  }

  if (status === GAME_STATUS.DRAW) {
    return `${describeLastComputerMove()}It's a draw!`;
  }

  if (!againstComputer) {
    return `${engine.currentPlayer.mark}'s turn`;
  }

  return controller.isComputerTurn()
    ? "The computer is thinking…"
    : `${describeLastComputerMove()}Your turn (${engine.currentPlayer.mark})`;
}

function describeStatistics() {
  const { wins, draws } = statistics.getTally(controller.mode);
  const winsOf = (player) => wins[player.mark] ?? 0;

  if (controller.isAgainstComputer()) {
    return [
      { label: "You", value: winsOf(humanPlayer) },
      { label: "Computer", value: winsOf(secondPlayer) },
      { label: "Draws", value: draws },
    ];
  }

  return [
    { label: `${humanPlayer.mark} wins`, value: winsOf(humanPlayer) },
    { label: `${secondPlayer.mark} wins`, value: winsOf(secondPlayer) },
    { label: "Draws", value: draws },
  ];
}

function update() {
  boardRenderer.render(engine.board.getCells(), describeStatus(), engine.result.line);
  historyRenderer.render(engine.moves);
  statisticsModeElement.textContent = MODE_LABELS[controller.mode];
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
update();
