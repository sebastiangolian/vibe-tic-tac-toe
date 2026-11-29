import { describe, expect, it } from "vitest";

import { Board } from "../src/Board.js";
import { MoveStrategy } from "../src/MoveStrategy.js";
import { RandomMoveStrategy } from "../src/RandomMoveStrategy.js";
import { MinimaxMoveStrategy } from "../src/MinimaxMoveStrategy.js";
import { ThreeByThreeWinStrategy } from "../src/ThreeByThreeWinStrategy.js";
import { boardFrom } from "./helpers.js";

const FULL_BOARD = "XOXXOOOXX";

describe("MoveStrategy", () => {
  it("must be implemented by a subclass", () => {
    expect(() => new MoveStrategy().chooseMove(new Board(), "O", "X")).toThrow(/subclass/);
  });
});

describe("RandomMoveStrategy", () => {
  it("implements the MoveStrategy abstraction", () => {
    expect(new RandomMoveStrategy()).toBeInstanceOf(MoveStrategy);
  });

  it.each([
    [0, 1],
    [0.5, 5],
    [0.999999, 8],
    [1, 8],
  ])("maps random value %s to an empty cell (%s)", (value, expected) => {
    const board = boardFrom("X...O....");
    const strategy = new RandomMoveStrategy(() => value);

    expect(strategy.chooseMove(board, "X", "O")).toBe(expected);
  });

  it("only ever picks empty cells", () => {
    const board = boardFrom("XOXOX.O.X");
    const strategy = new RandomMoveStrategy();

    for (let attempt = 0; attempt < 50; attempt += 1) {
      expect([5, 7]).toContain(strategy.chooseMove(board, "O", "X"));
    }
  });

  it("rejects a full board", () => {
    expect(() => new RandomMoveStrategy().chooseMove(boardFrom(FULL_BOARD), "O", "X")).toThrow(
      /no empty cell/
    );
  });
});

describe("MinimaxMoveStrategy", () => {
  const strategy = new MinimaxMoveStrategy(new ThreeByThreeWinStrategy());

  it("implements the MoveStrategy abstraction", () => {
    expect(strategy).toBeInstanceOf(MoveStrategy);
  });

  it.each([undefined, null, {}])("requires a win strategy: %o", (winStrategy) => {
    expect(() => new MinimaxMoveStrategy(winStrategy)).toThrow(TypeError);
  });

  it("takes a winning move", () => {
    // O can win with 5 (middle row); X threatens nothing.
    expect(strategy.chooseMove(boardFrom("X.XOO...X"), "O", "X")).toBe(5);
  });

  it("prefers winning over blocking", () => {
    // X threatens 2 (top row), but O can win at once with 5.
    expect(strategy.chooseMove(boardFrom("XX.OO...."), "O", "X")).toBe(5);
  });

  it("blocks the opponent's winning move", () => {
    // X threatens the top row at 2.
    expect(strategy.chooseMove(boardFrom("XX..O...."), "O", "X")).toBe(2);
  });

  it("answers a corner opening with the centre", () => {
    expect(strategy.chooseMove(boardFrom("X........"), "O", "X")).toBe(4);
  });

  it("plays the only remaining cell", () => {
    expect(strategy.chooseMove(boardFrom("XOXXOOOX."), "X", "O")).toBe(8);
  });

  it("does not modify the board", () => {
    const board = boardFrom("XX..O....");
    const before = board.getCells();

    strategy.chooseMove(board, "O", "X");

    expect(board.getCells()).toEqual(before);
  });

  it("rejects a full board", () => {
    expect(() => strategy.chooseMove(boardFrom(FULL_BOARD), "O", "X")).toThrow(/no empty cell/);
  });

  it("never loses as the second player, whatever the first player does", () => {
    const winStrategy = new ThreeByThreeWinStrategy();
    let gamesPlayed = 0;

    // Explores every possible sequence of moves by X, with O answering by minimax.
    const explore = (board) => {
      const result = winStrategy.getResult(board);
      if (result.status !== "in-progress") {
        expect(result.winner).not.toBe("X");
        gamesPlayed += 1;
        return;
      }

      for (const cellIndex of board.getEmptyCells()) {
        const next = board.clone();
        next.setCell(cellIndex, "X");
        if (winStrategy.getResult(next).status === "in-progress") {
          next.setCell(strategy.chooseMove(next, "O", "X"), "O");
        }
        explore(next);
      }
    };

    explore(new Board());

    expect(gamesPlayed).toBeGreaterThan(0);
  });

  it("never loses as the first player against a random opponent", () => {
    const winStrategy = new ThreeByThreeWinStrategy();
    let seed = 1;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const opponent = new RandomMoveStrategy(random);

    for (let game = 0; game < 30; game += 1) {
      const board = new Board();
      let marks = ["X", "O"];
      while (winStrategy.getResult(board).status === "in-progress") {
        const [mark, other] = marks;
        const player = mark === "X" ? strategy : opponent;
        board.setCell(player.chooseMove(board, mark, other), mark);
        marks = [other, mark];
      }
      expect(winStrategy.getResult(board).winner).not.toBe("O");
    }
  });
});
