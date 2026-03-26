import type { CellValue, Grid } from "../types";

/**
 * Check if placing `value` at (row, col) conflicts with any existing number.
 */
export function hasConflict(
  board: Grid,
  row: number,
  col: number,
  value: number
): boolean {
  if (value === 0) return false;

  // Check row
  for (let c = 0; c < 9; c++) {
    if (c !== col && board[row][c] === value) return true;
  }

  // Check column
  for (let r = 0; r < 9; r++) {
    if (r !== row && board[r][col] === value) return true;
  }

  // Check 3x3 box
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      const r = br + dr;
      const c = bc + dc;
      if (r !== row || c !== col) {
        if (board[r][c] === value) return true;
      }
    }
  }

  return false;
}

/**
 * Get all cells that conflict with the value at (row, col).
 */
export function getConflictingCells(
  board: Grid,
  row: number,
  col: number,
  value: number
): [number, number][] {
  if (value === 0) return [];
  const conflicts: [number, number][] = [];

  for (let c = 0; c < 9; c++) {
    if (c !== col && board[row][c] === value) conflicts.push([row, c]);
  }
  for (let r = 0; r < 9; r++) {
    if (r !== row && board[r][col] === value) conflicts.push([r, col]);
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      const r = br + dr;
      const c = bc + dc;
      if ((r !== row || c !== col) && board[r][c] === value) {
        if (!conflicts.some(([cr, cc]) => cr === r && cc === c)) {
          conflicts.push([r, c]);
        }
      }
    }
  }

  return conflicts;
}

/**
 * Check if the board is completely and correctly filled.
 */
export function isBoardComplete(board: Grid): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === 0) return false;
    }
  }
  // Verify all rows, columns, boxes
  for (let i = 0; i < 9; i++) {
    const rowSet = new Set<number>();
    const colSet = new Set<number>();
    for (let j = 0; j < 9; j++) {
      rowSet.add(board[i][j]);
      colSet.add(board[j][i]);
    }
    if (rowSet.size !== 9 || colSet.size !== 9) return false;
  }
  for (let br = 0; br < 9; br += 3) {
    for (let bc = 0; bc < 9; bc += 3) {
      const boxSet = new Set<number>();
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          boxSet.add(board[br + dr][bc + dc]);
        }
      }
      if (boxSet.size !== 9) return false;
    }
  }
  return true;
}

/**
 * Check if placing value matches the solution.
 */
export function isCorrectPlacement(
  solution: Grid,
  row: number,
  col: number,
  value: CellValue
): boolean {
  return solution[row][col] === value;
}

/**
 * Count the number of given (pre-filled) cells.
 */
export function countGivens(grid: Grid): number {
  let count = 0;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] !== 0) count++;
    }
  }
  return count;
}

/**
 * Get peer cells (same row, column, or box) for a given cell.
 */
export function getPeerCells(row: number, col: number): [number, number][] {
  const peers: [number, number][] = [];
  const seen = new Set<string>();
  const key = (r: number, c: number) => `${r},${c}`;

  seen.add(key(row, col));

  for (let c = 0; c < 9; c++) {
    if (!seen.has(key(row, c))) {
      peers.push([row, c]);
      seen.add(key(row, c));
    }
  }
  for (let r = 0; r < 9; r++) {
    if (!seen.has(key(r, col))) {
      peers.push([r, col]);
      seen.add(key(r, col));
    }
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      const r = br + dr;
      const c = bc + dc;
      if (!seen.has(key(r, c))) {
        peers.push([r, c]);
        seen.add(key(r, c));
      }
    }
  }
  return peers;
}
