import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Board } from "../src/Board.js";
import { Player } from "../src/Player.js";
import { ThreeByThreeWinStrategy } from "../src/ThreeByThreeWinStrategy.js";
import { GameEngine } from "../src/GameEngine.js";
import { GameStatistics } from "../src/GameStatistics.js";
import { GameController, GAME_MODE } from "../src/GameController.js";

const DELAY = 400;

// Always plays the lowest free cell, so computer moves are predictable.
const firstFreeCell = { chooseMove: vi.fn((board) => board.getEmptyCells()[0]) };

const createEngine = (players = [new Player("Player X", "X"), new Player("Player O", "O")]) =>
  new GameEngine(new Board(), players, new ThreeByThreeWinStrategy());

const createController = ({ engine = createEngine(), computerMark = "O", ...rest } = {}) => {
  const statistics = new GameStatistics({ load: () => null, save: () => {} });
  const onChange = vi.fn();
  const controller = new GameController({
    engine,
    statistics,
    computerMark,
    moveStrategies: {
      [GAME_MODE.COMPUTER_EASY]: firstFreeCell,
      [GAME_MODE.COMPUTER_HARD]: firstFreeCell,
    },
    onChange,
    computerDelayMs: DELAY,
    ...rest,
  });
  return { controller, engine, statistics, onChange };
};

const cellsOf = (engine) =>
  engine.board
    .getCells()
    .map((mark) => mark ?? ".")
    .join("");

beforeEach(() => {
  vi.useFakeTimers();
  firstFreeCell.chooseMove.mockClear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("GameController setup", () => {
  it("starts in two-player mode", () => {
    const { controller } = createController();

    expect(controller.mode).toBe(GAME_MODE.TWO_PLAYERS);
    expect(controller.isAgainstComputer()).toBe(false);
  });

  it("requires the computer mark to belong to a player", () => {
    expect(() => createController({ computerMark: "Z" })).toThrow(TypeError);
  });

  it("rejects an unknown mode", () => {
    const { controller } = createController();

    expect(() => controller.setMode("online")).toThrow(RangeError);
    expect(controller.mode).toBe(GAME_MODE.TWO_PLAYERS);
  });

  it("rejects a computer mode without a move strategy", () => {
    const { controller } = createController({ moveStrategies: {} });

    expect(() => controller.setMode(GAME_MODE.COMPUTER_HARD)).toThrow(/No move strategy/);
  });
});

describe("GameController in two-player mode", () => {
  it("plays both marks in turn and notifies after each move", () => {
    const { controller, engine, onChange } = createController();

    controller.selectCell(0);
    controller.selectCell(4);

    expect(cellsOf(engine)).toBe("X...O....");
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("ignores an occupied cell and moves after the game has ended", () => {
    const { controller, engine, onChange } = createController();
    [0, 3, 1, 4, 2].forEach((index) => controller.selectCell(index));
    onChange.mockClear();

    controller.selectCell(8);
    controller.selectCell(0);

    expect(cellsOf(engine)).toBe("XXXOO....");
    expect(onChange).not.toHaveBeenCalled();
  });

  it("never asks the computer for a move", () => {
    const { controller } = createController();

    controller.selectCell(0);
    vi.runAllTimers();

    expect(firstFreeCell.chooseMove).not.toHaveBeenCalled();
  });

  it("undoes a single move", () => {
    const { controller, engine } = createController();
    controller.selectCell(0);
    controller.selectCell(4);

    controller.undo();

    expect(cellsOf(engine)).toBe("X........");
    expect(engine.currentPlayer.mark).toBe("O");
  });

  it("records a finished game exactly once", () => {
    const { controller, statistics } = createController();

    [0, 3, 1, 4, 2].forEach((index) => controller.selectCell(index));

    expect(statistics.getTally(GAME_MODE.TWO_PLAYERS)).toEqual({ wins: { X: 1 }, draws: 0 });
  });

  it("records a draw", () => {
    const { controller, statistics } = createController();

    [0, 1, 2, 4, 3, 5, 7, 6, 8].forEach((index) => controller.selectCell(index));

    expect(statistics.getTally(GAME_MODE.TWO_PLAYERS)).toEqual({ wins: {}, draws: 1 });
  });
});

describe("GameController undo rules", () => {
  it("cannot undo before the first move", () => {
    const { controller, onChange } = createController();

    expect(controller.canUndo()).toBe(false);
    controller.undo();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("cannot undo a finished game, so its recorded result stays valid", () => {
    const { controller, engine, statistics } = createController();
    [0, 3, 1, 4, 2].forEach((index) => controller.selectCell(index));

    expect(controller.canUndo()).toBe(false);
    controller.undo();

    expect(engine.isOver()).toBe(true);
    expect(statistics.getTally(GAME_MODE.TWO_PLAYERS).wins.X).toBe(1);
  });
});

describe("GameController against the computer", () => {
  it("lets the computer reply after a delay", () => {
    const { controller, engine } = createController();
    controller.setMode(GAME_MODE.COMPUTER_EASY);

    controller.selectCell(4);

    expect(controller.isComputerTurn()).toBe(true);
    vi.advanceTimersByTime(DELAY - 1);
    expect(cellsOf(engine)).toBe("....X....");

    vi.advanceTimersByTime(1);
    expect(cellsOf(engine)).toBe("O...X....");
    expect(controller.isComputerTurn()).toBe(false);
  });

  it("passes the board and both marks to the move strategy", () => {
    const { controller, engine } = createController();
    controller.setMode(GAME_MODE.COMPUTER_HARD);

    controller.selectCell(4);
    vi.runAllTimers();

    expect(firstFreeCell.chooseMove).toHaveBeenCalledWith(engine.board, "O", "X");
  });

  it("ignores the player's clicks while the computer is thinking", () => {
    const { controller, engine } = createController();
    controller.setMode(GAME_MODE.COMPUTER_EASY);
    controller.selectCell(4);

    controller.selectCell(8);

    expect(cellsOf(engine)).toBe("....X....");
  });

  it("notifies when the computer has moved", () => {
    const { controller, onChange } = createController();
    controller.setMode(GAME_MODE.COMPUTER_EASY);
    controller.selectCell(4);
    onChange.mockClear();

    vi.runAllTimers();

    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("undoes the computer's reply together with the player's move", () => {
    const { controller, engine } = createController();
    controller.setMode(GAME_MODE.COMPUTER_EASY);
    controller.selectCell(4);
    vi.runAllTimers();
    controller.selectCell(8);
    vi.runAllTimers();

    controller.undo();

    expect(cellsOf(engine)).toBe("O...X....");
    expect(engine.currentPlayer.mark).toBe("X");
  });

  it("cancels the computer's pending reply when the player undoes", () => {
    const { controller, engine } = createController();
    controller.setMode(GAME_MODE.COMPUTER_EASY);
    controller.selectCell(4);

    controller.undo();
    vi.runAllTimers();

    expect(cellsOf(engine)).toBe(".........");
    expect(firstFreeCell.chooseMove).not.toHaveBeenCalled();
  });

  it("cancels the computer's pending reply on a new game", () => {
    const { controller, engine } = createController();
    controller.setMode(GAME_MODE.COMPUTER_EASY);
    controller.selectCell(4);

    controller.newGame();
    vi.runAllTimers();

    expect(cellsOf(engine)).toBe(".........");
  });

  it("records the computer's win", () => {
    const { controller, statistics } = createController();
    controller.setMode(GAME_MODE.COMPUTER_HARD);

    // The computer takes 0, 1, 2 (top row) while the player plays 4, 5, 8.
    for (const index of [4, 5, 8]) {
      controller.selectCell(index);
      vi.runAllTimers();
    }

    expect(statistics.getTally(GAME_MODE.COMPUTER_HARD)).toEqual({ wins: { O: 1 }, draws: 0 });
    expect(statistics.getTally(GAME_MODE.TWO_PLAYERS)).toEqual({ wins: {}, draws: 0 });
  });

  it("does not schedule a reply after the player's winning move", () => {
    const { controller, engine } = createController();
    controller.setMode(GAME_MODE.COMPUTER_EASY);

    // The computer answers with 0 and 1; the player completes the middle row with 3, 4, 5.
    for (const index of [3, 4, 5]) {
      controller.selectCell(index);
      vi.runAllTimers();
    }

    expect(engine.result.winner).toBe("X");
    expect(cellsOf(engine)).toBe("OO.XXX...");
    expect(firstFreeCell.chooseMove).toHaveBeenCalledTimes(2);
  });

  it("starts a new game when the mode changes", () => {
    const { controller, engine } = createController();
    controller.selectCell(0);

    controller.setMode(GAME_MODE.COMPUTER_EASY);

    expect(cellsOf(engine)).toBe(".........");
    expect(controller.isAgainstComputer()).toBe(true);
  });

  it("lets the computer open when it plays the first mark", () => {
    const engine = createEngine();
    const { controller } = createController({ engine, computerMark: "X" });

    controller.setMode(GAME_MODE.COMPUTER_EASY);
    vi.runAllTimers();

    expect(cellsOf(engine)).toBe("X........");
    expect(firstFreeCell.chooseMove).toHaveBeenCalledWith(engine.board, "X", "O");
  });
});

describe("GameController statistics", () => {
  it("clears the statistics and notifies", () => {
    const { controller, statistics, onChange } = createController();
    [0, 3, 1, 4, 2].forEach((index) => controller.selectCell(index));
    onChange.mockClear();

    controller.clearStatistics();

    expect(statistics.getTally(GAME_MODE.TWO_PLAYERS)).toEqual({ wins: {}, draws: 0 });
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
