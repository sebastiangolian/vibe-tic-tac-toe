import { Board } from "../src/Board.js";

/**
 * Builds a Board from a 9-character layout read row by row, e.g. "XO.X.O..X",
 * where "." marks an empty cell.
 *
 * @param {string} layout
 * @returns {Board}
 */
export function boardFrom(layout) {
  if (layout.length !== Board.SIZE * Board.SIZE) {
    throw new Error(`Expected a ${Board.SIZE * Board.SIZE}-character layout, got "${layout}"`);
  }

  const board = new Board();
  [...layout].forEach((mark, index) => {
    if (mark !== ".") {
      board.setCell(index, mark);
    }
  });
  return board;
}

/** Plays the given cell indices in order on the engine. */
export function playMoves(engine, moves) {
  moves.forEach((index) => engine.playMove(index));
}
