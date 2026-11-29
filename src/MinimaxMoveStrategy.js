import { MoveStrategy } from "./MoveStrategy.js";
import { GAME_STATUS } from "./WinStrategy.js";

// Score of a won position; quicker wins (and slower losses) are preferred by subtracting the
// number of moves it takes to get there.
const WIN_SCORE = 100;

// "Hard" computer opponent: searches the whole game tree with minimax and alpha-beta pruning,
// so it never loses. The rules come from the injected WinStrategy (Dependency Inversion), and
// the search runs on a copy of the board, so the real game state is never touched.
export class MinimaxMoveStrategy extends MoveStrategy {
  #winStrategy;

  /** @param {import("./WinStrategy.js").WinStrategy} winStrategy */
  constructor(winStrategy) {
    super();
    if (typeof winStrategy?.getResult !== "function") {
      throw new TypeError("MinimaxMoveStrategy requires a winStrategy implementing getResult()");
    }
    this.#winStrategy = winStrategy;
  }

  chooseMove(board, mark, opponentMark) {
    const emptyCells = board.getEmptyCells();
    if (emptyCells.length === 0) {
      throw new Error("There is no empty cell to play");
    }

    const scratch = board.clone();
    let bestMove = emptyCells[0];
    let bestScore = -Infinity;

    // Ties go to the lowest cell index, so the choice is deterministic.
    for (const cellIndex of emptyCells) {
      scratch.setCell(cellIndex, mark);
      const score = this.#minimax(scratch, mark, opponentMark, 1, false, bestScore, Infinity);
      scratch.clearCell(cellIndex);

      if (score > bestScore) {
        bestScore = score;
        bestMove = cellIndex;
      }
    }

    return bestMove;
  }

  #minimax(board, mark, opponentMark, depth, isMaximizing, alpha, beta) {
    const { status, winner } = this.#winStrategy.getResult(board);
    if (status === GAME_STATUS.WIN) {
      return winner === mark ? WIN_SCORE - depth : depth - WIN_SCORE;
    }
    if (status === GAME_STATUS.DRAW) {
      return 0;
    }

    const markToPlay = isMaximizing ? mark : opponentMark;
    let best = isMaximizing ? -Infinity : Infinity;

    for (const cellIndex of board.getEmptyCells()) {
      board.setCell(cellIndex, markToPlay);
      const score = this.#minimax(board, mark, opponentMark, depth + 1, !isMaximizing, alpha, beta);
      board.clearCell(cellIndex);

      if (isMaximizing) {
        best = Math.max(best, score);
        alpha = Math.max(alpha, best);
      } else {
        best = Math.min(best, score);
        beta = Math.min(beta, best);
      }
      if (beta <= alpha) {
        break;
      }
    }

    return best;
  }
}
