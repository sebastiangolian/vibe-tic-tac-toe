import { GAME_STATUS } from "./WinStrategy.js";

// The current game is designed for exactly two players taking alternate turns.
const PLAYER_COUNT = 2;

// A player's mark must be exactly one visible (non-whitespace) character, e.g. "X" or "O".
const MARK_PATTERN = /^\S$/u;

// Board methods the engine itself relies on.
const REQUIRED_BOARD_METHODS = ["setCell", "clearCell", "reset"];

/**
 * A move that has been played.
 *
 * @typedef {Object} Move
 * @property {number} cellIndex
 * @property {string} mark
 */

// Orchestrates a match: turn order, moves, move history, undo and outcome detection.
// Depends only on the Board and WinStrategy abstractions, received via constructor injection
// (Dependency Inversion) — it has no knowledge of their concrete implementations.
export class GameEngine {
  #board;
  #players;
  #winStrategy;
  #currentPlayerIndex;
  #result;
  /** @type {Readonly<Move>[]} */
  #moves = [];

  /**
   * @param {import("./Board.js").Board} board
   * @param {import("./Player.js").Player[]} players exactly two players with distinct,
   *   single-character marks; the first one moves first
   * @param {import("./WinStrategy.js").WinStrategy} winStrategy
   */
  constructor(board, players, winStrategy) {
    GameEngine.#assertValidBoard(board);
    GameEngine.#assertValidPlayers(players);
    GameEngine.#assertValidWinStrategy(winStrategy);

    this.#board = board;
    // Defensive copy: later changes to the caller's array must not affect the running game.
    this.#players = Object.freeze([...players]);
    this.#winStrategy = winStrategy;
    this.#currentPlayerIndex = 0;
    this.#result = GameEngine.#initialResult();
  }

  get board() {
    return this.#board;
  }

  /** @returns {ReadonlyArray<import("./Player.js").Player>} the players, in turn order */
  get players() {
    return this.#players;
  }

  get currentPlayer() {
    return this.#players[this.#currentPlayerIndex];
  }

  /** @returns {Readonly<import("./WinStrategy.js").GameResult>} */
  get result() {
    return this.#result;
  }

  /** @returns {ReadonlyArray<Readonly<Move>>} the moves of the current game, oldest first */
  get moves() {
    return Object.freeze([...this.#moves]);
  }

  isOver() {
    return this.#result.status !== GAME_STATUS.IN_PROGRESS;
  }

  playMove(cellIndex) {
    if (this.isOver()) {
      throw new Error("Cannot play a move after the game has ended");
    }

    const { mark } = this.currentPlayer;
    this.#board.setCell(cellIndex, mark);
    this.#moves.push(Object.freeze({ cellIndex, mark }));
    this.#updateResult();

    if (!this.isOver()) {
      this.#advanceToNextPlayer();
    }
  }

  canUndo() {
    return this.#moves.length > 0;
  }

  // Reverts the most recent move — also one that ended the game — and gives the turn back to
  // the player who made it.
  undoLastMove() {
    if (!this.canUndo()) {
      throw new Error("There is no move to undo");
    }

    const { cellIndex, mark } = this.#moves.pop();
    this.#board.clearCell(cellIndex);
    this.#currentPlayerIndex = this.#players.findIndex((player) => player.mark === mark);
    this.#updateResult();
  }

  reset() {
    this.#board.reset();
    this.#currentPlayerIndex = 0;
    this.#moves = [];
    this.#result = GameEngine.#initialResult();
  }

  #updateResult() {
    const result = this.#winStrategy.getResult(this.#board);
    this.#assertValidResult(result);
    this.#result = GameEngine.#freezeResult(result);
  }

  #advanceToNextPlayer() {
    this.#currentPlayerIndex = (this.#currentPlayerIndex + 1) % this.#players.length;
  }

  // Enforces the WinStrategy contract (see GameResult in WinStrategy.js), so a faulty strategy
  // fails loudly instead of silently corrupting the game state.
  #assertValidResult(result) {
    if (typeof result !== "object" || result === null) {
      throw new TypeError("WinStrategy.getResult must return a result object");
    }

    const { status, winner, line } = result;

    if (!Object.values(GAME_STATUS).includes(status)) {
      throw new TypeError(`WinStrategy returned an unknown status: ${String(status)}`);
    }

    if (status === GAME_STATUS.WIN) {
      if (!this.#players.some((player) => player.mark === winner)) {
        throw new TypeError(
          `WinStrategy returned a winner that is not a player's mark: ${String(winner)}`
        );
      }
      if (!Array.isArray(line) || line.length === 0 || !line.every(Number.isInteger)) {
        throw new TypeError("WinStrategy must return the winning line as cell indices");
      }
      return;
    }

    if (winner !== null || line !== null) {
      throw new TypeError(`WinStrategy must return no winner and no line for "${status}"`);
    }
  }

  static #freezeResult({ status, winner, line }) {
    return Object.freeze({
      status,
      winner,
      line: line === null ? null : Object.freeze([...line]),
    });
  }

  static #initialResult() {
    return GameEngine.#freezeResult({ status: GAME_STATUS.IN_PROGRESS, winner: null, line: null });
  }

  static #assertValidBoard(board) {
    const isValid =
      typeof board === "object" &&
      board !== null &&
      REQUIRED_BOARD_METHODS.every((method) => typeof board[method] === "function");

    if (!isValid) {
      throw new TypeError(
        `GameEngine requires a board implementing: ${REQUIRED_BOARD_METHODS.join(", ")}`
      );
    }
  }

  static #assertValidPlayers(players) {
    if (!Array.isArray(players) || players.length !== PLAYER_COUNT) {
      throw new TypeError(`GameEngine requires exactly ${PLAYER_COUNT} players`);
    }

    for (const player of players) {
      if (typeof player?.mark !== "string" || !MARK_PATTERN.test(player.mark)) {
        throw new TypeError(
          `Invalid player mark: ${String(player?.mark)} (expected a single non-whitespace character)`
        );
      }
    }

    const marks = new Set(players.map((player) => player.mark));
    if (marks.size !== players.length) {
      throw new TypeError("GameEngine requires players with distinct marks");
    }
  }

  static #assertValidWinStrategy(winStrategy) {
    if (typeof winStrategy?.getResult !== "function") {
      throw new TypeError("GameEngine requires a winStrategy implementing getResult(board)");
    }
  }
}
