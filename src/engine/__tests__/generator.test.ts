import { describe, it, expect } from "vitest";
import { generatePuzzle, fillGrid } from "../generator";
import { countSolutions } from "../solver";
import { seededRandom } from "../seed";
import { isBoardComplete } from "../validator";
import { countGivens } from "../validator";


describe("fillGrid", () => {
  it("produces a valid complete grid", () => {
    const random = seededRandom("fill-test");
    const grid = fillGrid(random);
    expect(isBoardComplete(grid)).toBe(true);
  });

  it("is deterministic with the same seed", () => {
    const rng1 = seededRandom("deterministic-test");
    const rng2 = seededRandom("deterministic-test");
    const grid1 = fillGrid(rng1);
    const grid2 = fillGrid(rng2);
    expect(grid1).toEqual(grid2);
  });
});

describe("generatePuzzle", () => {
  it("generates a valid easy puzzle", () => {
    const random = seededRandom("easy-gen-test");
    const { puzzle, solution } = generatePuzzle("easy", random);

    // Solution should be complete
    expect(isBoardComplete(solution)).toBe(true);

    // Puzzle should have empty cells
    const givens = countGivens(puzzle);
    expect(givens).toBeLessThan(81);
    expect(givens).toBeGreaterThanOrEqual(30); // Easy should have 35-40 but allow some margin

    // Puzzle should have a unique solution
    expect(countSolutions(puzzle, 2)).toBe(1);
  });

  it("generates a valid medium puzzle", () => {
    const random = seededRandom("medium-gen-test");
    const { puzzle, solution } = generatePuzzle("medium", random);
    expect(isBoardComplete(solution)).toBe(true);
    expect(countSolutions(puzzle, 2)).toBe(1);
  });

  it("is deterministic with the same seed", () => {
    const rng1 = seededRandom("determ-puzzle");
    const rng2 = seededRandom("determ-puzzle");
    const result1 = generatePuzzle("easy", rng1);
    const result2 = generatePuzzle("easy", rng2);
    expect(result1.puzzle).toEqual(result2.puzzle);
    expect(result1.solution).toEqual(result2.solution);
  });
});
