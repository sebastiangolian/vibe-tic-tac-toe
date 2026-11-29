import { describe, expect, it } from "vitest";

import { Board } from "../src/Board.js";
import { ThreeByThreeWinStrategy } from "../src/ThreeByThreeWinStrategy.js";
import { GAME_STATUS, WinStrategy } from "../src/WinStrategy.js";
import { boardFrom } from "./helpers.js";

const strategy = new ThreeByThreeWinStrategy();

const WINNING_LINES = [
  { name: "top row", line: [0, 1, 2] },
  { name: "middle row", line: [3, 4, 5] },
  { name: "bottom row", line: [6, 7, 8] },
  { name: "left column", line: [0, 3, 6] },
  { name: "middle column", line: [1, 4, 7] },
  { name: "right column", line: [2, 5, 8] },
  { name: "main diagonal", line: [0, 4, 8] },
  { name: "anti-diagonal", line: [2, 4, 6] },
];

// Board with only the given line filled with `mark`.
const boardWithLine = (line, mark) => {
  const board = new Board();
  line.forEach((index) => board.setCell(index, mark));
  return board;
};

describe("ThreeByThreeWinStrategy", () => {
  it("implements the WinStrategy abstraction", () => {
    expect(strategy).toBeInstanceOf(WinStrategy);
  });

  describe("winning combinations", () => {
    it("covers all 8 winning lines", () => {
      expect(WINNING_LINES).toHaveLength(8);
    });

    describe.each(["X", "O"])("for %s", (mark) => {
      it.each(WINNING_LINES)("detects a win on the $name", ({ line }) => {
        expect(strategy.getResult(boardWithLine(line, mark))).toEqual({
          status: GAME_STATUS.WIN,
          winner: mark,
          line,
        });
      });
    });

    it("detects a win among the opponent's marks", () => {
      // X X X
      // O O .
      // . . .
      expect(strategy.getResult(boardFrom("XXXOO...."))).toEqual({
        status: GAME_STATUS.WIN,
        winner: "X",
        line: [0, 1, 2],
      });
    });

    it("reports a win on a full board instead of a draw", () => {
      // X O X
      // O X O
      // O X X
      expect(strategy.getResult(boardFrom("XOXOXOOXX"))).toEqual({
        status: GAME_STATUS.WIN,
        winner: "X",
        line: [0, 4, 8],
      });
    });

    it("does not treat a line of mixed marks as a win", () => {
      expect(strategy.getResult(boardFrom("XXO......")).status).toBe(GAME_STATUS.IN_PROGRESS);
    });
  });

  describe("draw", () => {
    it.each([
      // X O X
      // X O O
      // O X X
      "XOXXOOOXX",
      // O X O
      // X X O
      // X O X
      "OXOXXOXOX",
    ])("detects a draw on a full board without a winner: %s", (layout) => {
      expect(strategy.getResult(boardFrom(layout))).toEqual({
        status: GAME_STATUS.DRAW,
        winner: null,
        line: null,
      });
    });
  });

  describe("game in progress", () => {
    it.each([
      { name: "an empty board", layout: "........." },
      { name: "a single move", layout: "....X...." },
      { name: "two in a row", layout: "XX..O...." },
      { name: "one empty cell left", layout: "XOXXOOOX." },
    ])("reports in-progress for $name", ({ layout }) => {
      expect(strategy.getResult(boardFrom(layout))).toEqual({
        status: GAME_STATUS.IN_PROGRESS,
        winner: null,
        line: null,
      });
    });
  });

  it("does not modify the board it evaluates", () => {
    const board = boardFrom("XXXOO....");
    const before = board.getCells();

    strategy.getResult(board);

    expect(board.getCells()).toEqual(before);
  });
});
