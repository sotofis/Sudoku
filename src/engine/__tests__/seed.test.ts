import { describe, it, expect } from "vitest";
import { mulberry32, stringToSeed, seededRandom, shuffleArray } from "../seed";

describe("mulberry32", () => {
  it("produces deterministic sequences", () => {
    const rng1 = mulberry32(42);
    const rng2 = mulberry32(42);
    const seq1 = Array.from({ length: 10 }, () => rng1());
    const seq2 = Array.from({ length: 10 }, () => rng2());
    expect(seq1).toEqual(seq2);
  });

  it("produces different sequences for different seeds", () => {
    const rng1 = mulberry32(42);
    const rng2 = mulberry32(43);
    const val1 = rng1();
    const val2 = rng2();
    expect(val1).not.toEqual(val2);
  });

  it("produces values in [0, 1)", () => {
    const rng = mulberry32(12345);
    for (let i = 0; i < 100; i++) {
      const val = rng();
      expect(val).toBeGreaterThanOrEqual(0);
      expect(val).toBeLessThan(1);
    }
  });
});

describe("stringToSeed", () => {
  it("produces consistent hashes", () => {
    expect(stringToSeed("daily-2026-03-26-easy")).toBe(
      stringToSeed("daily-2026-03-26-easy")
    );
  });

  it("produces different hashes for different strings", () => {
    expect(stringToSeed("daily-2026-03-26-easy")).not.toBe(
      stringToSeed("daily-2026-03-27-easy")
    );
  });
});

describe("seededRandom", () => {
  it("produces deterministic output from string seed", () => {
    const rng1 = seededRandom("test-seed");
    const rng2 = seededRandom("test-seed");
    const seq1 = Array.from({ length: 5 }, () => rng1());
    const seq2 = Array.from({ length: 5 }, () => rng2());
    expect(seq1).toEqual(seq2);
  });
});

describe("shuffleArray", () => {
  it("shuffles deterministically with seeded random", () => {
    const rng1 = seededRandom("shuffle-test");
    const rng2 = seededRandom("shuffle-test");
    const arr1 = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const arr2 = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    shuffleArray(arr1, rng1);
    shuffleArray(arr2, rng2);
    expect(arr1).toEqual(arr2);
  });

  it("contains all original elements", () => {
    const rng = seededRandom("preserve-test");
    const arr = [1, 2, 3, 4, 5];
    shuffleArray(arr, rng);
    expect(arr.sort()).toEqual([1, 2, 3, 4, 5]);
  });
});
