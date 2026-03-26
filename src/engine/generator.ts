import type { CellValue, Difficulty, Grid } from "../types";
import { DIFFICULTY_CONFIG } from "./difficulty";
import { shuffleArray } from "./seed";
import { countSolutions, solve } from "./solver";

/**
 * Create an empty 9x9 grid.
 */
export function createEmptyGrid(): Grid {
  return Array.from({ length: 9 }, () =>
    Array.from({ length: 9 }, () => 0 as CellValue)
  ) as Grid;
}

/**
 * Fill a complete valid Sudoku grid using randomized backtracking.
 */
export function fillGrid(random: () => number): Grid {
  const grid = createEmptyGrid();

  function fill(pos: number): boolean {
    if (pos === 81) return true;
    const r = Math.floor(pos / 9);
    const c = pos % 9;

    const nums = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9], random);

    for (const num of nums) {
      if (isValidPlacement(grid, r, c, num)) {
        grid[r][c] = num as CellValue;
        if (fill(pos + 1)) return true;
        grid[r][c] = 0;
      }
    }
    return false;
  }

  fill(0);
  return grid;
}

function isValidPlacement(
  grid: Grid,
  row: number,
  col: number,
  num: number
): boolean {
  for (let i = 0; i < 9; i++) {
    if (grid[row][i] === num) return false;
    if (grid[i][col] === num) return false;
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      if (grid[br + dr][bc + dc] === num) return false;
    }
  }
  return true;
}

/**
 * Generate a puzzle by removing cells from a complete grid.
 */
export function generatePuzzle(
  difficulty: Difficulty,
  random: () => number
): { puzzle: Grid; solution: Grid } {
  const solution = fillGrid(random);
  const puzzle = solution.map((row) => [...row]) as Grid;
  const config = DIFFICULTY_CONFIG[difficulty];

  // Create a list of all cell positions, shuffled
  const positions: [number, number][] = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      positions.push([r, c]);
    }
  }
  shuffleArray(positions, random);

  let givens = 81;

  for (const [r, c] of positions) {
    if (givens <= config.minGivens) break;

    const backup = puzzle[r][c];
    puzzle[r][c] = 0;

    // Check unique solution
    if (countSolutions(puzzle, 2) !== 1) {
      puzzle[r][c] = backup;
      continue;
    }

    // For non-evil difficulties, verify solvable with allowed techniques
    if (difficulty !== "evil") {
      const result = solve(puzzle, config.maxTechnique);
      if (!result.solved) {
        puzzle[r][c] = backup;
        continue;
      }
    }

    givens--;

    if (givens <= config.maxGivens && difficulty !== "evil") {
      // Check if we've reached the right difficulty range
      const result = solve(puzzle, config.maxTechnique);
      if (result.solved && givens <= config.maxGivens) {
        // Good enough for this difficulty
        if (givens <= config.minGivens + 2) break;
      }
    }
  }

  return { puzzle, solution };
}
