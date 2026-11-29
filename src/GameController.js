/** Available game modes. */
export const GAME_MODE = Object.freeze({
  TWO_PLAYERS: "two-players",
  COMPUTER_EASY: "computer-easy",
  COMPUTER_HARD: "computer-hard",
});

// Delay before the computer plays, so its move does not appear at the same instant as the
// player's own move.
const DEFAULT_COMPUTER_DELAY_MS = 400;

// Runs the game flow on top of GameEngine: the selected mode, the computer opponent's turns,
// undo and recording finished games in the statistics. Knows nothing about the DOM — the UI
// calls its methods and redraws itself in the onChange callback.
export class GameController {
  #engine;
  #statistics;
  #moveStrategies;
  #computerMark;
  #onChange;
  #computerDelayMs;
  #scheduler;
  #mode = GAME_MODE.TWO_PLAYERS;
  #pendingComputerMove = null;

  /**
   * @param {Object} options
   * @param {import("./GameEngine.js").GameEngine} options.engine
   * @param {import("./GameStatistics.js").GameStatistics} options.statistics
   * @param {Record<string, import("./MoveStrategy.js").MoveStrategy>} options.moveStrategies the
   *   computer's move strategy for each computer mode
   * @param {string} options.computerMark the mark the computer plays with
   * @param {() => void} [options.onChange] called after every change of the game state
   * @param {number} [options.computerDelayMs]
   * @param {Pick<typeof globalThis, "setTimeout" | "clearTimeout">} [options.scheduler]
   *   timer functions; replaceable in tests
   */
  constructor({
    engine,
    statistics,
    moveStrategies,
    computerMark,
    onChange = () => {},
    computerDelayMs = DEFAULT_COMPUTER_DELAY_MS,
    scheduler = globalThis,
  }) {
    if (!engine?.players?.some((player) => player.mark === computerMark)) {
      throw new TypeError("GameController requires the computer mark to be a player's mark");
    }
    this.#engine = engine;
    this.#statistics = statistics;
    this.#moveStrategies = moveStrategies;
    this.#computerMark = computerMark;
    this.#onChange = onChange;
    this.#computerDelayMs = computerDelayMs;
    this.#scheduler = scheduler;
  }

  get engine() {
    return this.#engine;
  }

  get mode() {
    return this.#mode;
  }

  get computerMark() {
    return this.#computerMark;
  }

  isAgainstComputer() {
    return this.#mode !== GAME_MODE.TWO_PLAYERS;
  }

  isComputerTurn() {
    return (
      this.isAgainstComputer() &&
      !this.#engine.isOver() &&
      this.#engine.currentPlayer.mark === this.#computerMark
    );
  }

  /** Switching modes always starts a new game; the unfinished one is not recorded. */
  setMode(mode) {
    if (!Object.values(GAME_MODE).includes(mode)) {
      throw new RangeError(`Unknown game mode: ${String(mode)}`);
    }
    if (mode !== GAME_MODE.TWO_PLAYERS && !this.#moveStrategies[mode]) {
      throw new Error(`No move strategy configured for mode: ${mode}`);
    }
    this.#mode = mode;
    this.newGame();
  }

  /** Plays the selected cell for the human player; ignored when it is not a legal move. */
  selectCell(index) {
    if (this.#engine.isOver() || this.isComputerTurn() || !this.#engine.board.isCellEmpty(index)) {
      return;
    }
    this.#play(index);
  }

  // A finished game is already counted in the statistics, so it can no longer be undone.
  canUndo() {
    return !this.#engine.isOver() && this.#engine.canUndo();
  }

  /**
   * Reverts the most recent move. Against the computer, it reverts moves until it is the human
   * player's turn again — usually the computer's reply and the player's own move.
   */
  undo() {
    if (!this.canUndo()) {
      return;
    }

    this.#cancelComputerMove();
    this.#engine.undoLastMove();
    while (this.isComputerTurn() && this.#engine.canUndo()) {
      this.#engine.undoLastMove();
    }
    this.#notify();
  }

  newGame() {
    this.#cancelComputerMove();
    this.#engine.reset();
    // The computer may be the player who moves first.
    this.#scheduleComputerMoveIfNeeded();
    this.#notify();
  }

  /** Clears the statistics of every mode. */
  clearStatistics() {
    this.#statistics.clear();
    this.#notify();
  }

  #play(index) {
    this.#engine.playMove(index);
    if (this.#engine.isOver()) {
      this.#statistics.record(this.#mode, this.#engine.result);
    }
    this.#scheduleComputerMoveIfNeeded();
    this.#notify();
  }

  #scheduleComputerMoveIfNeeded() {
    if (!this.isComputerTurn()) {
      return;
    }

    this.#pendingComputerMove = this.#scheduler.setTimeout(() => {
      this.#pendingComputerMove = null;
      const opponent = this.#engine.players.find(({ mark }) => mark !== this.#computerMark);
      const strategy = this.#moveStrategies[this.#mode];
      this.#play(strategy.chooseMove(this.#engine.board, this.#computerMark, opponent.mark));
    }, this.#computerDelayMs);
  }

  #cancelComputerMove() {
    if (this.#pendingComputerMove !== null) {
      this.#scheduler.clearTimeout(this.#pendingComputerMove);
      this.#pendingComputerMove = null;
    }
  }

  #notify() {
    this.#onChange();
  }
}
