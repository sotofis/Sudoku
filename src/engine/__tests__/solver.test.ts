import { describe, it, expect } from "vitest";
import { solve } from "../solver";
import type { Grid, CellValue } from "../../types";

const EASY_PUZZLE: Grid = [
  [5, 3, 0, 0, 7, 0, 0, 0, 0],
  [6, 0, 0, 1, 9, 5, 0, 0, 0],
  [0, 9, 8, 0, 0, 0, 0, 6, 0],
  [8, 0, 0, 0, 6, 0, 0, 0, 3],
  [4, 0, 0, 8, 0, 3, 0, 0, 1],
  [7, 0, 0, 0, 2, 0, 0, 0, 6],
  [0, 6, 0, 0, 0, 0, 2, 8, 0],
  [0, 0, 0, 4, 1, 9, 0, 0, 5],
  [0, 0, 0, 0, 8, 0, 0, 7, 9],
] as Grid;

const EASY_SOLUTION: Grid = [
  [5, 3, 4, 6, 7, 8, 9, 1, 2],
  [6, 7, 2, 1, 9, 5, 3, 4, 8],
  [1, 9, 8, 3, 4, 2, 5, 6, 7],
  [8, 5, 9, 7, 6, 1, 4, 2, 3],
  [4, 2, 6, 8, 5, 3, 7, 9, 1],
  [7, 1, 3, 9, 2, 4, 8, 5, 6],
  [9, 6, 1, 5, 3, 7, 2, 8, 4],
  [2, 8, 7, 4, 1, 9, 6, 3, 5],
  [3, 4, 5, 2, 8, 6, 1, 7, 9],
] as Grid;

describe("solve", () => {
  it("solves a known puzzle correctly", () => {
    const result = solve(EASY_PUZZLE);
    expect(result.solved).toBe(true);
    expect(result.solution).toEqual(EASY_SOLUTION);
  });

  it("solves with backtracking fallback", () => {
    const result = solve(EASY_PUZZLE, "backtracking");
    expect(result.solved).toBe(true);
    expect(result.solution).toEqual(EASY_SOLUTION);
  });

  it("reports techniques used", () => {
    const result = solve(EASY_PUZZLE);
    expect(result.techniquesUsed.size).toBeGreaterThan(0);
  });

  it("fails with restricted techniques on hard puzzles", () => {
    const empty: Grid = Array.from({ length: 9 }, () =>
      Array(9).fill(0)
    ) as Grid;
    const result = solve(empty, "naked_single");
    expect(result.solved).toBe(false);
  });

  it("solves a nearly-complete grid", () => {
    const nearComplete = EASY_SOLUTION.map((r) => [...r]) as Grid;
    nearComplete[0][0] = 0 as CellValue;
    nearComplete[0][1] = 0 as CellValue;
    nearComplete[0][2] = 0 as CellValue;
    const result = solve(nearComplete, "backtracking");
    expect(result.solved).toBe(true);
    expect(result.solution?.[0][0]).toBe(5);
    expect(result.solution?.[0][1]).toBe(3);
    expect(result.solution?.[0][2]).toBe(4);
  });

  it("returns steps for solved puzzle", () => {
    const result = solve(EASY_PUZZLE, "hidden_single");
    expect(result.steps.length).toBeGreaterThan(0);
    for (const step of result.steps) {
      expect(step.row).toBeGreaterThanOrEqual(0);
      expect(step.row).toBeLessThan(9);
      expect(step.col).toBeGreaterThanOrEqual(0);
      expect(step.col).toBeLessThan(9);
      expect(step.value).toBeGreaterThanOrEqual(1);
      expect(step.value).toBeLessThanOrEqual(9);
    }
  });
});
