import { describe, it, expect } from "vitest";
import { hasConflict, getConflictingCells, isBoardComplete, getPeerCells, countGivens } from "../validator";
import type { Grid, CellValue } from "../../types";

const COMPLETE_GRID: Grid = [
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

describe("hasConflict", () => {
  it("detects row conflict", () => {
    const grid: Grid = Array.from({ length: 9 }, () => Array(9).fill(0)) as Grid;
    grid[0][0] = 5 as CellValue;
    grid[0][4] = 5 as CellValue;
    expect(hasConflict(grid, 0, 4, 5)).toBe(true);
  });

  it("detects column conflict", () => {
    const grid: Grid = Array.from({ length: 9 }, () => Array(9).fill(0)) as Grid;
    grid[0][0] = 5 as CellValue;
    grid[3][0] = 5 as CellValue;
    expect(hasConflict(grid, 3, 0, 5)).toBe(true);
  });

  it("detects box conflict", () => {
    const grid: Grid = Array.from({ length: 9 }, () => Array(9).fill(0)) as Grid;
    grid[0][0] = 5 as CellValue;
    grid[2][2] = 5 as CellValue;
    expect(hasConflict(grid, 2, 2, 5)).toBe(true);
  });

  it("returns false when no conflict", () => {
    const grid: Grid = Array.from({ length: 9 }, () => Array(9).fill(0)) as Grid;
    grid[0][0] = 5 as CellValue;
    expect(hasConflict(grid, 4, 4, 5)).toBe(false);
  });

  it("returns false for value 0", () => {
    expect(hasConflict(COMPLETE_GRID, 0, 0, 0)).toBe(false);
  });
});

describe("getConflictingCells", () => {
  it("returns conflicting cells in row, column, and box", () => {
    const grid: Grid = Array.from({ length: 9 }, () => Array(9).fill(0)) as Grid;
    grid[0][0] = 5 as CellValue;
    grid[0][5] = 5 as CellValue; // row conflict
    grid[4][0] = 5 as CellValue; // column conflict
    grid[1][1] = 5 as CellValue; // box conflict

    const conflicts = getConflictingCells(grid, 0, 0, 5);
    expect(conflicts.length).toBe(3);
  });
});

describe("isBoardComplete", () => {
  it("returns true for a valid complete grid", () => {
    expect(isBoardComplete(COMPLETE_GRID)).toBe(true);
  });

  it("returns false for incomplete grid", () => {
    const grid = COMPLETE_GRID.map((r) => [...r]) as Grid;
    grid[0][0] = 0 as CellValue;
    expect(isBoardComplete(grid)).toBe(false);
  });

  it("returns false for invalid complete grid", () => {
    const grid = COMPLETE_GRID.map((r) => [...r]) as Grid;
    grid[0][0] = grid[0][1]; // Duplicate in row
    expect(isBoardComplete(grid)).toBe(false);
  });
});

describe("getPeerCells", () => {
  it("returns 20 peers for any cell", () => {
    const peers = getPeerCells(4, 4);
    expect(peers.length).toBe(20);
  });

  it("does not include the cell itself", () => {
    const peers = getPeerCells(0, 0);
    expect(peers.some(([r, c]) => r === 0 && c === 0)).toBe(false);
  });
});

describe("countGivens", () => {
  it("counts 81 for a complete grid", () => {
    expect(countGivens(COMPLETE_GRID)).toBe(81);
  });

  it("counts 0 for an empty grid", () => {
    const empty: Grid = Array.from({ length: 9 }, () => Array(9).fill(0)) as Grid;
    expect(countGivens(empty)).toBe(0);
  });
});
