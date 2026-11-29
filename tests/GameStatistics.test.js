import { describe, expect, it, vi } from "vitest";

import { GameStatistics } from "../src/GameStatistics.js";
import { LocalStorageStatisticsStore } from "../src/LocalStorageStatisticsStore.js";

const X_WIN = { status: "win", winner: "X", line: [0, 1, 2] };
const O_WIN = { status: "win", winner: "O", line: [0, 4, 8] };
const DRAW = { status: "draw", winner: null, line: null };

const memoryStore = (initial = null) => ({ load: vi.fn(() => initial), save: vi.fn() });

/** Minimal in-memory implementation of the Web Storage interface. */
const createStorage = () => {
  const items = new Map();
  return {
    getItem: (key) => (items.has(key) ? items.get(key) : null),
    setItem: (key, value) => items.set(key, String(value)),
    removeItem: (key) => items.delete(key),
  };
};

describe("GameStatistics", () => {
  it.each([undefined, null, {}, { load() {} }])("requires a store: %o", (store) => {
    expect(() => new GameStatistics(store)).toThrow(TypeError);
  });

  it("starts with an empty tally for every mode", () => {
    const statistics = new GameStatistics(memoryStore());

    expect(statistics.getTally("two-players")).toEqual({ wins: {}, draws: 0 });
  });

  it("counts wins per mark and draws", () => {
    const statistics = new GameStatistics(memoryStore());

    statistics.record("two-players", X_WIN);
    statistics.record("two-players", X_WIN);
    statistics.record("two-players", O_WIN);
    statistics.record("two-players", DRAW);

    expect(statistics.getTally("two-players")).toEqual({ wins: { X: 2, O: 1 }, draws: 1 });
  });

  it("keeps the modes apart", () => {
    const statistics = new GameStatistics(memoryStore());

    statistics.record("two-players", X_WIN);
    statistics.record("computer-hard", DRAW);

    expect(statistics.getTally("two-players")).toEqual({ wins: { X: 1 }, draws: 0 });
    expect(statistics.getTally("computer-hard")).toEqual({ wins: {}, draws: 1 });
  });

  it("rejects a game that is still in progress", () => {
    const store = memoryStore();
    const statistics = new GameStatistics(store);

    expect(() =>
      statistics.record("two-players", { status: "in-progress", winner: null, line: null })
    ).toThrow(/finished game/);
    expect(store.save).not.toHaveBeenCalled();
  });

  it("returns a copy that cannot change the recorded results", () => {
    const statistics = new GameStatistics(memoryStore());
    statistics.record("two-players", X_WIN);

    const tally = statistics.getTally("two-players");
    tally.wins.X = 99;
    tally.draws = 99;

    expect(statistics.getTally("two-players")).toEqual({ wins: { X: 1 }, draws: 0 });
  });

  it("loads earlier results from the store", () => {
    const store = memoryStore({ "two-players": { wins: { O: 4 }, draws: 2 } });
    const statistics = new GameStatistics(store);

    statistics.record("two-players", O_WIN);

    expect(statistics.getTally("two-players")).toEqual({ wins: { O: 5 }, draws: 2 });
  });

  it("saves after every recorded game", () => {
    const store = memoryStore();
    const statistics = new GameStatistics(store);

    statistics.record("two-players", X_WIN);

    expect(store.save).toHaveBeenLastCalledWith({ "two-players": { wins: { X: 1 }, draws: 0 } });
  });

  it("clears every mode and saves the empty statistics", () => {
    const store = memoryStore({ "two-players": { wins: { X: 1 }, draws: 0 } });
    const statistics = new GameStatistics(store);

    statistics.clear();

    expect(statistics.getTally("two-players")).toEqual({ wins: {}, draws: 0 });
    expect(store.save).toHaveBeenLastCalledWith({});
  });
});

describe("LocalStorageStatisticsStore", () => {
  const KEY = "test:statistics";

  it("returns null when nothing has been saved", () => {
    expect(new LocalStorageStatisticsStore(createStorage(), KEY).load()).toBeNull();
  });

  it("round-trips saved statistics", () => {
    const storage = createStorage();
    const tallies = { "computer-easy": { wins: { X: 3, O: 1 }, draws: 2 } };

    new LocalStorageStatisticsStore(storage, KEY).save(tallies);

    expect(new LocalStorageStatisticsStore(storage, KEY).load()).toEqual(tallies);
  });

  it("persists results across GameStatistics instances", () => {
    const storage = createStorage();
    new GameStatistics(new LocalStorageStatisticsStore(storage, KEY)).record("two-players", X_WIN);

    const reloaded = new GameStatistics(new LocalStorageStatisticsStore(storage, KEY));

    expect(reloaded.getTally("two-players")).toEqual({ wins: { X: 1 }, draws: 0 });
  });

  it("uses a default key", () => {
    const storage = createStorage();

    new LocalStorageStatisticsStore(storage).save({});

    expect(storage.getItem("vibe-tic-tac-toe:statistics")).toBe("{}");
  });

  it.each([
    ["invalid JSON", "{not json"],
    ["an array", "[]"],
    ["a number", "42"],
    ["a tally that is not an object", '{"two-players": 3}'],
    ["a negative count", '{"two-players": {"wins": {"X": -1}, "draws": 0}}'],
    ["a fractional count", '{"two-players": {"wins": {}, "draws": 1.5}}'],
    ["a missing draws count", '{"two-players": {"wins": {}}}'],
    ["wins that are not an object", '{"two-players": {"wins": [1], "draws": 0}}'],
  ])("ignores %s", (_description, raw) => {
    const storage = createStorage();
    storage.setItem(KEY, raw);

    expect(new LocalStorageStatisticsStore(storage, KEY).load()).toBeNull();
  });

  it("works without storage", () => {
    const store = new LocalStorageStatisticsStore(null, KEY);

    expect(() => store.save({})).not.toThrow();
    expect(store.load()).toBeNull();
  });

  it("survives storage that throws", () => {
    const failingStorage = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    const store = new LocalStorageStatisticsStore(failingStorage, KEY);

    expect(store.load()).toBeNull();
    expect(() => store.save({})).not.toThrow();
  });
});
