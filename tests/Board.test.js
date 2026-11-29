import { beforeEach, describe, expect, it } from "vitest";

import { Board } from "../src/Board.js";

const INVALID_INDICES = [-1, 9, 100, 1.5, NaN, Infinity, "0", null, undefined];

describe("Board", () => {
  let board;

  beforeEach(() => {
    board = new Board();
  });

  describe("initial state", () => {
    it("starts with nine empty cells", () => {
      expect(board.getCells()).toEqual(Array(9).fill(null));
      expect(board.getEmptyCells()).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
      expect(board.isFull()).toBe(false);
    });
  });

  describe("setCell / getCell", () => {
    it("stores a mark in an empty cell", () => {
      board.setCell(4, "X");

      expect(board.getCell(4)).toBe("X");
      expect(board.isCellEmpty(4)).toBe(false);
      expect(board.getEmptyCells()).not.toContain(4);
    });

    it("accepts the first and last cell indices", () => {
      board.setCell(0, "X");
      board.setCell(8, "O");

      expect(board.getCell(0)).toBe("X");
      expect(board.getCell(8)).toBe("O");
    });
  });

  describe("invalid index", () => {
    it.each(INVALID_INDICES)("getCell rejects %s", (index) => {
      expect(() => board.getCell(index)).toThrow(RangeError);
    });

    it.each(INVALID_INDICES)("setCell rejects %s", (index) => {
      expect(() => board.setCell(index, "X")).toThrow(RangeError);
    });

    it.each(INVALID_INDICES)("clearCell rejects %s", (index) => {
      expect(() => board.clearCell(index)).toThrow(RangeError);
    });

    it.each(INVALID_INDICES)("isCellEmpty rejects %s", (index) => {
      expect(() => board.isCellEmpty(index)).toThrow(RangeError);
    });

    it("leaves the board untouched after a rejected move", () => {
      expect(() => board.setCell(9, "X")).toThrow(/Invalid cell index: 9/);
      expect(board.getCells()).toEqual(Array(9).fill(null));
    });
  });

  describe("occupied cell", () => {
    it("rejects a second mark on the same cell and keeps the original one", () => {
      board.setCell(2, "X");

      expect(() => board.setCell(2, "O")).toThrow(/Cell 2 is already occupied/);
      expect(board.getCell(2)).toBe("X");
    });

    it("rejects overwriting a cell with the same mark", () => {
      board.setCell(2, "X");

      expect(() => board.setCell(2, "X")).toThrow(/already occupied/);
    });
  });

  describe("clearCell", () => {
    it("empties an occupied cell so it can be played again", () => {
      board.setCell(4, "X");

      board.clearCell(4);

      expect(board.isCellEmpty(4)).toBe(true);
      expect(board.getEmptyCells()).toContain(4);
      board.setCell(4, "O");
      expect(board.getCell(4)).toBe("O");
    });

    it("rejects clearing an empty cell", () => {
      expect(() => board.clearCell(4)).toThrow(/Cell 4 is already empty/);
    });
  });

  describe("clone", () => {
    it("copies the current cells", () => {
      board.setCell(0, "X");
      board.setCell(4, "O");

      const copy = board.clone();

      expect(copy).toBeInstanceOf(Board);
      expect(copy.getCells()).toEqual(board.getCells());
    });

    it("is independent of the original board", () => {
      board.setCell(0, "X");
      const copy = board.clone();

      copy.setCell(1, "O");
      board.clearCell(0);

      expect(board.getCell(1)).toBeNull();
      expect(copy.getCell(0)).toBe("X");
    });
  });

  describe("isFull", () => {
    it("is false while at least one cell is empty", () => {
      for (let index = 0; index < 8; index += 1) {
        board.setCell(index, index % 2 === 0 ? "X" : "O");
      }

      expect(board.isFull()).toBe(false);
      expect(board.getEmptyCells()).toEqual([8]);
    });

    it("is true once every cell is occupied", () => {
      for (let index = 0; index < 9; index += 1) {
        board.setCell(index, index % 2 === 0 ? "X" : "O");
      }

      expect(board.isFull()).toBe(true);
      expect(board.getEmptyCells()).toEqual([]);
    });
  });

  describe("getCells", () => {
    it("returns a copy that cannot modify the board", () => {
      const cells = board.getCells();
      cells[0] = "X";

      expect(board.getCell(0)).toBeNull();
    });
  });

  describe("reset", () => {
    it("clears every cell", () => {
      board.setCell(0, "X");
      board.setCell(4, "O");
      board.setCell(8, "X");

      board.reset();

      expect(board.getCells()).toEqual(Array(9).fill(null));
      expect(board.isFull()).toBe(false);
    });

    it("allows playing on previously occupied cells", () => {
      board.setCell(0, "X");
      board.reset();

      board.setCell(0, "O");

      expect(board.getCell(0)).toBe("O");
    });
  });
});
