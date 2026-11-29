import { describe, expect, it, vi } from "vitest";

import { Board } from "../src/Board.js";
import { Player } from "../src/Player.js";
import { ThreeByThreeWinStrategy } from "../src/ThreeByThreeWinStrategy.js";
import { GameEngine } from "../src/GameEngine.js";
import { playMoves } from "./helpers.js";

const createPlayers = () => [new Player("Player X", "X"), new Player("Player O", "O")];

// Spread (not destructuring defaults) so an explicit `undefined` override is passed through.
const createEngine = (overrides = {}) => {
  const { board, players, winStrategy } = {
    board: new Board(),
    players: createPlayers(),
    winStrategy: new ThreeByThreeWinStrategy(),
    ...overrides,
  };
  return new GameEngine(board, players, winStrategy);
};

const strategyReturning = (result) => ({ getResult: () => result });

// X: 0, 1, 2 (top row); O: 3, 4.
const X_WINS_MOVES = [0, 3, 1, 4, 2];
// X: 0, 1, 8; O: 3, 4, 5 (middle row).
const O_WINS_MOVES = [0, 3, 1, 4, 8, 5];
// Final board: X O X / X O O / O X X.
const DRAW_MOVES = [0, 1, 2, 4, 3, 5, 7, 6, 8];

describe("GameEngine constructor validation", () => {
  it("accepts a valid setup", () => {
    const engine = createEngine();
    expect(engine.currentPlayer.mark).toBe("X");
    expect(engine.result.status).toBe("in-progress");
  });

  it.each([undefined, null, {}, { setCell() {} }])("rejects an invalid board: %o", (board) => {
    expect(() => createEngine({ board })).toThrow(TypeError);
  });

  it.each([undefined, null, "XO", {}])("rejects players that are not an array: %o", (players) => {
    expect(() => createEngine({ players })).toThrow(TypeError);
  });

  it("rejects fewer than two players", () => {
    expect(() => createEngine({ players: [new Player("Player X", "X")] })).toThrow(/exactly 2/);
  });

  it("rejects more than two players", () => {
    const players = [...createPlayers(), new Player("Player Z", "Z")];
    expect(() => createEngine({ players })).toThrow(/exactly 2/);
  });

  it("rejects players sharing the same mark", () => {
    const players = [new Player("First", "X"), new Player("Second", "X")];
    expect(() => createEngine({ players })).toThrow(/distinct marks/);
  });

  it.each([undefined, null, "", " ", "XX", 1])("rejects an invalid mark: %o", (mark) => {
    const players = [new Player("Player X", "X"), new Player("Broken", mark)];
    expect(() => createEngine({ players })).toThrow(/Invalid player mark/);
  });

  it("rejects a missing player entry", () => {
    expect(() => createEngine({ players: [new Player("Player X", "X"), null] })).toThrow(TypeError);
  });

  it.each([undefined, null, {}, { getResult: "nope" }])(
    "rejects an invalid win strategy: %o",
    (winStrategy) => {
      expect(() => createEngine({ winStrategy })).toThrow(TypeError);
    }
  );
});

describe("GameEngine player turn order", () => {
  it("lets the first player move first", () => {
    const engine = createEngine();

    engine.playMove(4);

    expect(engine.board.getCell(4)).toBe("X");
  });

  it("alternates between the two players", () => {
    const engine = createEngine();
    const marksToMove = [];

    for (const index of [0, 1, 2, 3, 5]) {
      marksToMove.push(engine.currentPlayer.mark);
      engine.playMove(index);
    }

    expect(marksToMove).toEqual(["X", "O", "X", "O", "X"]);
    expect(engine.board.getCells().slice(0, 6)).toEqual(["X", "O", "X", "O", null, "X"]);
  });

  it("respects the order the players were passed in", () => {
    const engine = createEngine({ players: createPlayers().reverse() });

    expect(engine.currentPlayer.mark).toBe("O");
    engine.playMove(0);
    expect(engine.currentPlayer.mark).toBe("X");
  });

  it("keeps the same player's turn after a move on an occupied cell", () => {
    const engine = createEngine();
    engine.playMove(0);

    expect(() => engine.playMove(0)).toThrow(/already occupied/);
    expect(engine.currentPlayer.mark).toBe("O");
    expect(engine.board.getCell(0)).toBe("X");
  });

  it("keeps the same player's turn after a move on an invalid cell", () => {
    const engine = createEngine();

    expect(() => engine.playMove(9)).toThrow(RangeError);
    expect(engine.currentPlayer.mark).toBe("X");
  });
});

describe("GameEngine outcome", () => {
  it("reports a win for the first player", () => {
    const engine = createEngine();

    playMoves(engine, X_WINS_MOVES);

    expect(engine.isOver()).toBe(true);
    expect(engine.result).toEqual({ status: "win", winner: "X", line: [0, 1, 2] });
  });

  it("reports a win for the second player", () => {
    const engine = createEngine();

    playMoves(engine, O_WINS_MOVES);

    expect(engine.isOver()).toBe(true);
    expect(engine.result).toEqual({ status: "win", winner: "O", line: [3, 4, 5] });
  });

  it("keeps the winner as the current player", () => {
    const engine = createEngine();

    playMoves(engine, X_WINS_MOVES);

    expect(engine.currentPlayer.mark).toBe("X");
  });

  it("reports a draw when the board fills up without a winner", () => {
    const engine = createEngine();

    playMoves(engine, DRAW_MOVES);

    expect(engine.isOver()).toBe(true);
    expect(engine.result).toEqual({ status: "draw", winner: null, line: null });
  });

  it("is not over while the game is in progress", () => {
    const engine = createEngine();

    playMoves(engine, X_WINS_MOVES.slice(0, -1));

    expect(engine.isOver()).toBe(false);
    expect(engine.result).toEqual({ status: "in-progress", winner: null, line: null });
  });
});

describe("GameEngine after the game ends", () => {
  it.each([
    { outcome: "a win", moves: X_WINS_MOVES, nextMove: 8 },
    { outcome: "a draw", moves: DRAW_MOVES, nextMove: 0 },
  ])("rejects any move after $outcome", ({ moves, nextMove }) => {
    const engine = createEngine();
    playMoves(engine, moves);
    const cellsBefore = engine.board.getCells();
    const resultBefore = engine.result;

    expect(() => engine.playMove(nextMove)).toThrow(/after the game has ended/);
    expect(engine.board.getCells()).toEqual(cellsBefore);
    expect(engine.result).toBe(resultBefore);
  });

  it("does not consult the win strategy for a rejected move", () => {
    const winStrategy = new ThreeByThreeWinStrategy();
    const engine = createEngine({ winStrategy });
    playMoves(engine, X_WINS_MOVES);
    const getResult = vi.spyOn(winStrategy, "getResult");

    expect(() => engine.playMove(8)).toThrow();
    expect(getResult).not.toHaveBeenCalled();
  });
});

describe("GameEngine reset", () => {
  it("starts a fresh game after a win", () => {
    const engine = createEngine();
    playMoves(engine, X_WINS_MOVES);

    engine.reset();

    expect(engine.isOver()).toBe(false);
    expect(engine.result).toEqual({ status: "in-progress", winner: null, line: null });
    expect(engine.currentPlayer.mark).toBe("X");
    expect(engine.board.getCells()).toEqual(Array(9).fill(null));
  });

  it("gives the first move back to the first player mid-game", () => {
    const engine = createEngine();
    engine.playMove(0);

    engine.reset();

    expect(engine.currentPlayer.mark).toBe("X");
  });

  it("accepts moves again after a draw", () => {
    const engine = createEngine();
    playMoves(engine, DRAW_MOVES);

    engine.reset();
    engine.playMove(0);

    expect(engine.board.getCell(0)).toBe("X");
  });
});

describe("GameEngine state integrity", () => {
  it("keeps a defensive copy of the players array", () => {
    const players = createPlayers();
    const engine = createEngine({ players });

    players.reverse();
    players.push(new Player("Intruder", "Z"));

    expect(engine.currentPlayer.mark).toBe("X");
    engine.playMove(0);
    expect(engine.currentPlayer.mark).toBe("O");
    engine.playMove(1);
    expect(engine.currentPlayer.mark).toBe("X");
  });

  it("exposes a read-only result", () => {
    const engine = createEngine();
    playMoves(engine, X_WINS_MOVES);

    expect(engine.result).toEqual({ status: "win", winner: "X", line: [0, 1, 2] });
    expect(Object.isFrozen(engine.result)).toBe(true);
    expect(Object.isFrozen(engine.result.line)).toBe(true);
  });
});

describe("GameEngine win strategy contract", () => {
  it.each([
    ["a non-object", "win"],
    ["null", null],
    ["an unknown status", { status: "finished", winner: null, line: null }],
    ["a winner that is not a player's mark", { status: "win", winner: "Z", line: [0, 1, 2] }],
    ["a win without a line", { status: "win", winner: "X", line: null }],
    ["a win with non-integer indices", { status: "win", winner: "X", line: ["0", 1, 2] }],
    ["a draw with a winner", { status: "draw", winner: "X", line: null }],
    ["an in-progress result with a line", { status: "in-progress", winner: null, line: [0, 1, 2] }],
  ])("rejects %s", (_description, result) => {
    const engine = createEngine({ winStrategy: strategyReturning(result) });
    expect(() => engine.playMove(0)).toThrow(TypeError);
  });

  it("accepts a valid result from a custom strategy", () => {
    const engine = createEngine({
      winStrategy: strategyReturning({ status: "win", winner: "X", line: [0, 4, 8] }),
    });
    engine.playMove(0);
    expect(engine.result).toEqual({ status: "win", winner: "X", line: [0, 4, 8] });
  });

  it("passes the board to the win strategy", () => {
    const board = new Board();
    const getResult = vi.fn(() => ({ status: "in-progress", winner: null, line: null }));
    const engine = createEngine({ board, winStrategy: { getResult } });

    engine.playMove(0);

    expect(getResult).toHaveBeenCalledWith(board);
  });
});
