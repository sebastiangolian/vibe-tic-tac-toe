import { MoveStrategy } from "./MoveStrategy.js";

// "Easy" computer opponent: plays a random empty cell.
export class RandomMoveStrategy extends MoveStrategy {
  #random;

  /** @param {() => number} random returns a number in [0, 1), like Math.random */
  constructor(random = Math.random) {
    super();
    this.#random = random;
  }

  chooseMove(board) {
    const emptyCells = board.getEmptyCells();
    if (emptyCells.length === 0) {
      throw new Error("There is no empty cell to play");
    }

    const lastPosition = emptyCells.length - 1;
    const position = Math.min(Math.floor(this.#random() * emptyCells.length), lastPosition);
    return emptyCells[position];
  }
}
