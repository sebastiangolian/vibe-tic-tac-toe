import { describe, expect, it, vi } from "vitest";

import { LanguageStore } from "../src/LanguageStore.js";

const createStorage = () => {
  const values = new Map();
  return {
    getItem: vi.fn((key) => (values.has(key) ? values.get(key) : null)),
    setItem: vi.fn((key, value) => values.set(key, String(value))),
  };
};

const throwingStorage = () => ({
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
});

describe("LanguageStore", () => {
  it("returns null when nothing was saved", () => {
    expect(new LanguageStore(createStorage()).load()).toBeNull();
  });

  it("loads the saved language", () => {
    const storage = createStorage();

    new LanguageStore(storage).save("pl");

    expect(new LanguageStore(storage).load()).toBe("pl");
  });

  it("works without storage", () => {
    const store = new LanguageStore(null);

    expect(() => store.save("es")).not.toThrow();
    expect(store.load()).toBeNull();
  });

  it("ignores storage errors", () => {
    const store = new LanguageStore(throwingStorage());

    expect(() => store.save("es")).not.toThrow();
    expect(store.load()).toBeNull();
  });
});
