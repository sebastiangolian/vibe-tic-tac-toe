import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { Board } from "../src/Board.js";
import { Player } from "../src/Player.js";
import { ThreeByThreeWinStrategy } from "../src/ThreeByThreeWinStrategy.js";
import { GameEngine } from "../src/GameEngine.js";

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

describe("GameEngine constructor validation", () => {
  it("accepts a valid setup", () => {
    const engine = createEngine();
    assert.equal(engine.currentPlayer.mark, "X");
    assert.equal(engine.result.status, "in-progress");
  });

  for (const board of [undefined, null, {}, { setCell() {} }]) {
    it(`rejects an invalid board: ${JSON.stringify(board)}`, () => {
      assert.throws(() => createEngine({ board }), TypeError);
    });
  }

  for (const players of [undefined, null, "XO", {}]) {
    it(`rejects players that are not an array: ${JSON.stringify(players)}`, () => {
      assert.throws(() => createEngine({ players }), TypeError);
    });
  }

  it("rejects fewer than two players", () => {
    assert.throws(() => createEngine({ players: [new Player("Player X", "X")] }), /exactly 2/);
  });

  it("rejects more than two players", () => {
    const players = [...createPlayers(), new Player("Player Z", "Z")];
    assert.throws(() => createEngine({ players }), /exactly 2/);
  });

  it("rejects players sharing the same mark", () => {
    const players = [new Player("First", "X"), new Player("Second", "X")];
    assert.throws(() => createEngine({ players }), /distinct marks/);
  });

  for (const mark of [undefined, null, "", " ", "XX", 1]) {
    it(`rejects an invalid mark: ${JSON.stringify(mark)}`, () => {
      const players = [new Player("Player X", "X"), new Player("Broken", mark)];
      assert.throws(() => createEngine({ players }), /Invalid player mark/);
    });
  }

  it("rejects a missing player entry", () => {
    assert.throws(() => createEngine({ players: [new Player("Player X", "X"), null] }), TypeError);
  });

  for (const winStrategy of [undefined, null, {}, { getResult: "nope" }]) {
    it(`rejects an invalid win strategy: ${JSON.stringify(winStrategy)}`, () => {
      assert.throws(() => createEngine({ winStrategy }), TypeError);
    });
  }
});

describe("GameEngine state integrity", () => {
  it("keeps a defensive copy of the players array", () => {
    const players = createPlayers();
    const engine = createEngine({ players });

    players.reverse();
    players.push(new Player("Intruder", "Z"));

    assert.equal(engine.currentPlayer.mark, "X");
    engine.playMove(0);
    assert.equal(engine.currentPlayer.mark, "O");
    engine.playMove(1);
    assert.equal(engine.currentPlayer.mark, "X");
  });

  it("exposes a read-only result", () => {
    const engine = createEngine();
    [0, 3, 1, 4, 2].forEach((index) => engine.playMove(index));

    assert.deepEqual(engine.result, { status: "win", winner: "X", line: [0, 1, 2] });
    assert.ok(Object.isFrozen(engine.result));
    assert.ok(Object.isFrozen(engine.result.line));
  });

  it("detects a draw and blocks further moves", () => {
    const engine = createEngine();
    [0, 1, 2, 4, 3, 5, 7, 6, 8].forEach((index) => engine.playMove(index));

    assert.deepEqual(engine.result, { status: "draw", winner: null, line: null });
    assert.throws(() => engine.playMove(0), /after the game has ended/);
  });
});

describe("GameEngine win strategy contract", () => {
  const invalidResults = {
    "a non-object": "win",
    null: null,
    "an unknown status": { status: "finished", winner: null, line: null },
    "a winner that is not a player's mark": { status: "win", winner: "Z", line: [0, 1, 2] },
    "a win without a line": { status: "win", winner: "X", line: null },
    "a win with non-integer indices": { status: "win", winner: "X", line: ["0", 1, 2] },
    "a draw with a winner": { status: "draw", winner: "X", line: null },
    "an in-progress result with a line": { status: "in-progress", winner: null, line: [0, 1, 2] },
  };

  for (const [description, result] of Object.entries(invalidResults)) {
    it(`rejects ${description}`, () => {
      const engine = createEngine({ winStrategy: strategyReturning(result) });
      assert.throws(() => engine.playMove(0), TypeError);
    });
  }

  it("accepts a valid result from a custom strategy", () => {
    const engine = createEngine({
      winStrategy: strategyReturning({ status: "win", winner: "X", line: [0, 4, 8] }),
    });
    engine.playMove(0);
    assert.deepEqual(engine.result, { status: "win", winner: "X", line: [0, 4, 8] });
  });
});
