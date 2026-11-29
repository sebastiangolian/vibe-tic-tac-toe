// Number of rows and columns of the standard board.
const GRID_SIZE = 3;

/**
 * 1-based row and column of a cell index, for messages shown to players.
 *
 * @param {number} index
 * @returns {{ row: number, column: number }}
 */
export function cellPosition(index) {
  return { row: Math.floor(index / GRID_SIZE) + 1, column: (index % GRID_SIZE) + 1 };
}
