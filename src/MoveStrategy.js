// Abstraction for choosing a computer player's move. Different playing styles or difficulty
// levels are separate implementations, so new ones can be added without changing the game flow
// that uses them (Open/Closed).
export class MoveStrategy {
  /**
   * Picks a cell to play without modifying the board.
   *
   * @param {import("./Board.js").Board} board the current board; has at least one empty cell
   * @param {string} mark the mark of the player to move
   * @param {string} opponentMark the mark of the other player
   * @returns {number} the index of an empty cell
   */
  chooseMove(board, mark, opponentMark) {
    throw new Error("chooseMove must be implemented by a subclass");
  }
}
