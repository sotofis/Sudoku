import type { CellValue, Grid } from "../types";

export type SolveTechnique =
  | "naked_single"
  | "hidden_single"
  | "naked_pair"
  | "hidden_pair"
  | "pointing_pair"
  | "naked_triple"
  | "hidden_triple"
  | "box_line_reduction"
  | "x_wing"
  | "swordfish"
  | "backtracking";

export interface SolveStep {
  technique: SolveTechnique;
  row: number;
  col: number;
  value: number;
  description: string;
}

export interface SolveResult {
  solved: boolean;
  solution: Grid | null;
  steps: SolveStep[];
  techniquesUsed: Set<SolveTechnique>;
}

type Candidates = number[][][];

function cloneGrid(grid: Grid): Grid {
  return grid.map((row) => [...row]) as Grid;
}

function getCandidates(grid: Grid): Candidates {
  const candidates: Candidates = Array.from({ length: 9 }, () =>
    Array.from({ length: 9 }, () => [])
  );
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] === 0) {
        const used = new Set<number>();
        for (let i = 0; i < 9; i++) {
          if (grid[r][i] !== 0) used.add(grid[r][i]);
          if (grid[i][c] !== 0) used.add(grid[i][c]);
        }
        const br = Math.floor(r / 3) * 3;
        const bc = Math.floor(c / 3) * 3;
        for (let dr = 0; dr < 3; dr++) {
          for (let dc = 0; dc < 3; dc++) {
            if (grid[br + dr][bc + dc] !== 0) used.add(grid[br + dr][bc + dc]);
          }
        }
        for (let v = 1; v <= 9; v++) {
          if (!used.has(v)) candidates[r][c].push(v);
        }
      }
    }
  }
  return candidates;
}

function removeCandidateFromPeers(
  candidates: Candidates,
  row: number,
  col: number,
  value: number
): void {
  for (let i = 0; i < 9; i++) {
    candidates[row][i] = candidates[row][i].filter((v) => v !== value);
    candidates[i][col] = candidates[i][col].filter((v) => v !== value);
  }
  const br = Math.floor(row / 3) * 3;
  const bc = Math.floor(col / 3) * 3;
  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      candidates[br + dr][bc + dc] = candidates[br + dr][bc + dc].filter(
        (v) => v !== value
      );
    }
  }
  candidates[row][col] = [];
}

function placeValue(
  grid: Grid,
  candidates: Candidates,
  row: number,
  col: number,
  value: number
): void {
  grid[row][col] = value as CellValue;
  removeCandidateFromPeers(candidates, row, col, value);
}

function findNakedSingles(
  grid: Grid,
  candidates: Candidates,
  steps: SolveStep[]
): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] === 0 && candidates[r][c].length === 1) {
        const val = candidates[r][c][0];
        steps.push({
          technique: "naked_single",
          row: r,
          col: c,
          value: val,
          description: `Cell R${r + 1}C${c + 1} can only be ${val}`,
        });
        placeValue(grid, candidates, r, c, val);
        return true;
      }
    }
  }
  return false;
}

function findHiddenSingles(
  grid: Grid,
  candidates: Candidates,
  steps: SolveStep[]
): boolean {
  // Check rows
  for (let r = 0; r < 9; r++) {
    for (let v = 1; v <= 9; v++) {
      const positions: number[] = [];
      for (let c = 0; c < 9; c++) {
        if (candidates[r][c].includes(v)) positions.push(c);
      }
      if (positions.length === 1) {
        const c = positions[0];
        steps.push({
          technique: "hidden_single",
          row: r,
          col: c,
          value: v,
          description: `${v} can only go in R${r + 1}C${c + 1} in row ${r + 1}`,
        });
        placeValue(grid, candidates, r, c, v);
        return true;
      }
    }
  }
  // Check columns
  for (let c = 0; c < 9; c++) {
    for (let v = 1; v <= 9; v++) {
      const positions: number[] = [];
      for (let r = 0; r < 9; r++) {
        if (candidates[r][c].includes(v)) positions.push(r);
      }
      if (positions.length === 1) {
        const r = positions[0];
        steps.push({
          technique: "hidden_single",
          row: r,
          col: c,
          value: v,
          description: `${v} can only go in R${r + 1}C${c + 1} in column ${c + 1}`,
        });
        placeValue(grid, candidates, r, c, v);
        return true;
      }
    }
  }
  // Check boxes
  for (let br = 0; br < 9; br += 3) {
    for (let bc = 0; bc < 9; bc += 3) {
      for (let v = 1; v <= 9; v++) {
        const positions: [number, number][] = [];
        for (let dr = 0; dr < 3; dr++) {
          for (let dc = 0; dc < 3; dc++) {
            if (candidates[br + dr][bc + dc].includes(v)) {
              positions.push([br + dr, bc + dc]);
            }
          }
        }
        if (positions.length === 1) {
          const [r, c] = positions[0];
          steps.push({
            technique: "hidden_single",
            row: r,
            col: c,
            value: v,
            description: `${v} can only go in R${r + 1}C${c + 1} in its box`,
          });
          placeValue(grid, candidates, r, c, v);
          return true;
        }
      }
    }
  }
  return false;
}

function findNakedPairs(candidates: Candidates): boolean {
  let changed = false;
  // Check rows
  for (let r = 0; r < 9; r++) {
    const cells = [];
    for (let c = 0; c < 9; c++) {
      if (candidates[r][c].length === 2) cells.push(c);
    }
    for (let i = 0; i < cells.length; i++) {
      for (let j = i + 1; j < cells.length; j++) {
        const a = candidates[r][cells[i]];
        const b = candidates[r][cells[j]];
        if (a[0] === b[0] && a[1] === b[1]) {
          for (let c = 0; c < 9; c++) {
            if (c !== cells[i] && c !== cells[j]) {
              const before = candidates[r][c].length;
              candidates[r][c] = candidates[r][c].filter(
                (v) => !a.includes(v)
              );
              if (candidates[r][c].length < before) changed = true;
            }
          }
        }
      }
    }
  }
  // Check columns
  for (let c = 0; c < 9; c++) {
    const cells = [];
    for (let r = 0; r < 9; r++) {
      if (candidates[r][c].length === 2) cells.push(r);
    }
    for (let i = 0; i < cells.length; i++) {
      for (let j = i + 1; j < cells.length; j++) {
        const a = candidates[cells[i]][c];
        const b = candidates[cells[j]][c];
        if (a[0] === b[0] && a[1] === b[1]) {
          for (let r = 0; r < 9; r++) {
            if (r !== cells[i] && r !== cells[j]) {
              const before = candidates[r][c].length;
              candidates[r][c] = candidates[r][c].filter(
                (v) => !a.includes(v)
              );
              if (candidates[r][c].length < before) changed = true;
            }
          }
        }
      }
    }
  }
  // Check boxes
  for (let br = 0; br < 9; br += 3) {
    for (let bc = 0; bc < 9; bc += 3) {
      const cells: [number, number][] = [];
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          if (candidates[br + dr][bc + dc].length === 2) {
            cells.push([br + dr, bc + dc]);
          }
        }
      }
      for (let i = 0; i < cells.length; i++) {
        for (let j = i + 1; j < cells.length; j++) {
          const a = candidates[cells[i][0]][cells[i][1]];
          const b = candidates[cells[j][0]][cells[j][1]];
          if (a[0] === b[0] && a[1] === b[1]) {
            for (let dr = 0; dr < 3; dr++) {
              for (let dc = 0; dc < 3; dc++) {
                const r = br + dr;
                const c = bc + dc;
                if (
                  !(r === cells[i][0] && c === cells[i][1]) &&
                  !(r === cells[j][0] && c === cells[j][1])
                ) {
                  const before = candidates[r][c].length;
                  candidates[r][c] = candidates[r][c].filter(
                    (v) => !a.includes(v)
                  );
                  if (candidates[r][c].length < before) changed = true;
                }
              }
            }
          }
        }
      }
    }
  }
  return changed;
}

function findPointingPairs(candidates: Candidates): boolean {
  let changed = false;
  for (let br = 0; br < 9; br += 3) {
    for (let bc = 0; bc < 9; bc += 3) {
      for (let v = 1; v <= 9; v++) {
        const positions: [number, number][] = [];
        for (let dr = 0; dr < 3; dr++) {
          for (let dc = 0; dc < 3; dc++) {
            if (candidates[br + dr][bc + dc].includes(v)) {
              positions.push([br + dr, bc + dc]);
            }
          }
        }
        if (positions.length < 2 || positions.length > 3) continue;
        // Check if all in same row
        if (positions.every(([r]) => r === positions[0][0])) {
          const row = positions[0][0];
          for (let c = 0; c < 9; c++) {
            if (c >= bc && c < bc + 3) continue;
            const before = candidates[row][c].length;
            candidates[row][c] = candidates[row][c].filter((x) => x !== v);
            if (candidates[row][c].length < before) changed = true;
          }
        }
        // Check if all in same column
        if (positions.every(([, c]) => c === positions[0][1])) {
          const col = positions[0][1];
          for (let r = 0; r < 9; r++) {
            if (r >= br && r < br + 3) continue;
            const before = candidates[r][col].length;
            candidates[r][col] = candidates[r][col].filter((x) => x !== v);
            if (candidates[r][col].length < before) changed = true;
          }
        }
      }
    }
  }
  return changed;
}

function findHiddenPairs(candidates: Candidates): boolean {
  let changed = false;

  const checkGroup = (cells: [number, number][]) => {
    for (let v1 = 1; v1 <= 8; v1++) {
      for (let v2 = v1 + 1; v2 <= 9; v2++) {
        const positions: number[] = [];
        for (let i = 0; i < cells.length; i++) {
          const [r, c] = cells[i];
          if (candidates[r][c].includes(v1) || candidates[r][c].includes(v2)) {
            positions.push(i);
          }
        }
        if (positions.length === 2) {
          const [r1, c1] = cells[positions[0]];
          const [r2, c2] = cells[positions[1]];
          if (
            candidates[r1][c1].includes(v1) &&
            candidates[r1][c1].includes(v2) &&
            candidates[r2][c2].includes(v1) &&
            candidates[r2][c2].includes(v2)
          ) {
            const before1 = candidates[r1][c1].length;
            const before2 = candidates[r2][c2].length;
            candidates[r1][c1] = [v1, v2];
            candidates[r2][c2] = [v1, v2];
            if (
              candidates[r1][c1].length < before1 ||
              candidates[r2][c2].length < before2
            ) {
              changed = true;
            }
          }
        }
      }
    }
  };

  for (let r = 0; r < 9; r++) {
    const cells: [number, number][] = [];
    for (let c = 0; c < 9; c++) if (candidates[r][c].length > 0) cells.push([r, c]);
    checkGroup(cells);
  }
  for (let c = 0; c < 9; c++) {
    const cells: [number, number][] = [];
    for (let r = 0; r < 9; r++) if (candidates[r][c].length > 0) cells.push([r, c]);
    checkGroup(cells);
  }
  for (let br = 0; br < 9; br += 3) {
    for (let bc = 0; bc < 9; bc += 3) {
      const cells: [number, number][] = [];
      for (let dr = 0; dr < 3; dr++)
        for (let dc = 0; dc < 3; dc++)
          if (candidates[br + dr][bc + dc].length > 0)
            cells.push([br + dr, bc + dc]);
      checkGroup(cells);
    }
  }
  return changed;
}

function findNakedTriples(candidates: Candidates): boolean {
  let changed = false;

  const checkGroup = (cells: [number, number][]) => {
    const emptyCells = cells.filter(
      ([r, c]) => candidates[r][c].length >= 2 && candidates[r][c].length <= 3
    );
    for (let i = 0; i < emptyCells.length; i++) {
      for (let j = i + 1; j < emptyCells.length; j++) {
        for (let k = j + 1; k < emptyCells.length; k++) {
          const union = new Set([
            ...candidates[emptyCells[i][0]][emptyCells[i][1]],
            ...candidates[emptyCells[j][0]][emptyCells[j][1]],
            ...candidates[emptyCells[k][0]][emptyCells[k][1]],
          ]);
          if (union.size === 3) {
            const tripleVals = [...union];
            for (const [r, c] of cells) {
              if (
                (r === emptyCells[i][0] && c === emptyCells[i][1]) ||
                (r === emptyCells[j][0] && c === emptyCells[j][1]) ||
                (r === emptyCells[k][0] && c === emptyCells[k][1])
              )
                continue;
              const before = candidates[r][c].length;
              candidates[r][c] = candidates[r][c].filter(
                (v) => !tripleVals.includes(v)
              );
              if (candidates[r][c].length < before) changed = true;
            }
          }
        }
      }
    }
  };

  for (let r = 0; r < 9; r++) {
    const cells: [number, number][] = [];
    for (let c = 0; c < 9; c++) if (candidates[r][c].length > 0) cells.push([r, c]);
    checkGroup(cells);
  }
  for (let c = 0; c < 9; c++) {
    const cells: [number, number][] = [];
    for (let r = 0; r < 9; r++) if (candidates[r][c].length > 0) cells.push([r, c]);
    checkGroup(cells);
  }
  for (let br = 0; br < 9; br += 3) {
    for (let bc = 0; bc < 9; bc += 3) {
      const cells: [number, number][] = [];
      for (let dr = 0; dr < 3; dr++)
        for (let dc = 0; dc < 3; dc++)
          if (candidates[br + dr][bc + dc].length > 0)
            cells.push([br + dr, bc + dc]);
      checkGroup(cells);
    }
  }
  return changed;
}

function findBoxLineReduction(candidates: Candidates): boolean {
  let changed = false;
  // For each row, check if a candidate is restricted to one box
  for (let r = 0; r < 9; r++) {
    for (let v = 1; v <= 9; v++) {
      const cols: number[] = [];
      for (let c = 0; c < 9; c++) {
        if (candidates[r][c].includes(v)) cols.push(c);
      }
      if (cols.length < 2 || cols.length > 3) continue;
      const bc = Math.floor(cols[0] / 3) * 3;
      if (cols.every((c) => c >= bc && c < bc + 3)) {
        const br = Math.floor(r / 3) * 3;
        for (let dr = 0; dr < 3; dr++) {
          const rr = br + dr;
          if (rr === r) continue;
          for (let dc = 0; dc < 3; dc++) {
            const cc = bc + dc;
            const before = candidates[rr][cc].length;
            candidates[rr][cc] = candidates[rr][cc].filter((x) => x !== v);
            if (candidates[rr][cc].length < before) changed = true;
          }
        }
      }
    }
  }
  // For each column
  for (let c = 0; c < 9; c++) {
    for (let v = 1; v <= 9; v++) {
      const rows: number[] = [];
      for (let r = 0; r < 9; r++) {
        if (candidates[r][c].includes(v)) rows.push(r);
      }
      if (rows.length < 2 || rows.length > 3) continue;
      const br = Math.floor(rows[0] / 3) * 3;
      if (rows.every((r) => r >= br && r < br + 3)) {
        const bc = Math.floor(c / 3) * 3;
        for (let dc = 0; dc < 3; dc++) {
          const cc = bc + dc;
          if (cc === c) continue;
          for (let dr = 0; dr < 3; dr++) {
            const rr = br + dr;
            const before = candidates[rr][cc].length;
            candidates[rr][cc] = candidates[rr][cc].filter((x) => x !== v);
            if (candidates[rr][cc].length < before) changed = true;
          }
        }
      }
    }
  }
  return changed;
}

function findXWing(candidates: Candidates): boolean {
  let changed = false;
  // Row-based X-Wing
  for (let v = 1; v <= 9; v++) {
    for (let r1 = 0; r1 < 8; r1++) {
      const cols1: number[] = [];
      for (let c = 0; c < 9; c++) {
        if (candidates[r1][c].includes(v)) cols1.push(c);
      }
      if (cols1.length !== 2) continue;
      for (let r2 = r1 + 1; r2 < 9; r2++) {
        const cols2: number[] = [];
        for (let c = 0; c < 9; c++) {
          if (candidates[r2][c].includes(v)) cols2.push(c);
        }
        if (
          cols2.length === 2 &&
          cols2[0] === cols1[0] &&
          cols2[1] === cols1[1]
        ) {
          for (let r = 0; r < 9; r++) {
            if (r === r1 || r === r2) continue;
            for (const c of cols1) {
              const before = candidates[r][c].length;
              candidates[r][c] = candidates[r][c].filter((x) => x !== v);
              if (candidates[r][c].length < before) changed = true;
            }
          }
        }
      }
    }
    // Column-based X-Wing
    for (let c1 = 0; c1 < 8; c1++) {
      const rows1: number[] = [];
      for (let r = 0; r < 9; r++) {
        if (candidates[r][c1].includes(v)) rows1.push(r);
      }
      if (rows1.length !== 2) continue;
      for (let c2 = c1 + 1; c2 < 9; c2++) {
        const rows2: number[] = [];
        for (let r = 0; r < 9; r++) {
          if (candidates[r][c2].includes(v)) rows2.push(r);
        }
        if (
          rows2.length === 2 &&
          rows2[0] === rows1[0] &&
          rows2[1] === rows1[1]
        ) {
          for (let c = 0; c < 9; c++) {
            if (c === c1 || c === c2) continue;
            for (const r of rows1) {
              const before = candidates[r][c].length;
              candidates[r][c] = candidates[r][c].filter((x) => x !== v);
              if (candidates[r][c].length < before) changed = true;
            }
          }
        }
      }
    }
  }
  return changed;
}

function findSwordfish(candidates: Candidates): boolean {
  let changed = false;
  for (let v = 1; v <= 9; v++) {
    // Row-based swordfish
    const rowCols: Map<number, number[]> = new Map();
    for (let r = 0; r < 9; r++) {
      const cols: number[] = [];
      for (let c = 0; c < 9; c++) {
        if (candidates[r][c].includes(v)) cols.push(c);
      }
      if (cols.length >= 2 && cols.length <= 3) rowCols.set(r, cols);
    }
    const rows = [...rowCols.keys()];
    for (let i = 0; i < rows.length; i++) {
      for (let j = i + 1; j < rows.length; j++) {
        for (let k = j + 1; k < rows.length; k++) {
          const union = new Set([
            ...rowCols.get(rows[i])!,
            ...rowCols.get(rows[j])!,
            ...rowCols.get(rows[k])!,
          ]);
          if (union.size === 3) {
            const sfCols = [...union];
            for (let r = 0; r < 9; r++) {
              if (r === rows[i] || r === rows[j] || r === rows[k]) continue;
              for (const c of sfCols) {
                const before = candidates[r][c].length;
                candidates[r][c] = candidates[r][c].filter((x) => x !== v);
                if (candidates[r][c].length < before) changed = true;
              }
            }
          }
        }
      }
    }
    // Column-based swordfish
    const colRows: Map<number, number[]> = new Map();
    for (let c = 0; c < 9; c++) {
      const rs: number[] = [];
      for (let r = 0; r < 9; r++) {
        if (candidates[r][c].includes(v)) rs.push(r);
      }
      if (rs.length >= 2 && rs.length <= 3) colRows.set(c, rs);
    }
    const cols = [...colRows.keys()];
    for (let i = 0; i < cols.length; i++) {
      for (let j = i + 1; j < cols.length; j++) {
        for (let k = j + 1; k < cols.length; k++) {
          const union = new Set([
            ...colRows.get(cols[i])!,
            ...colRows.get(cols[j])!,
            ...colRows.get(cols[k])!,
          ]);
          if (union.size === 3) {
            const sfRows = [...union];
            for (let c = 0; c < 9; c++) {
              if (c === cols[i] || c === cols[j] || c === cols[k]) continue;
              for (const r of sfRows) {
                const before = candidates[r][c].length;
                candidates[r][c] = candidates[r][c].filter((x) => x !== v);
                if (candidates[r][c].length < before) changed = true;
              }
            }
          }
        }
      }
    }
  }
  return changed;
}

function solveWithBacktracking(grid: Grid): Grid | null {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (grid[r][c] === 0) {
        const cands = getCandidates(grid);
        for (const val of cands[r][c]) {
          grid[r][c] = val as CellValue;
          const result = solveWithBacktracking(grid);
          if (result) return result;
          grid[r][c] = 0;
        }
        return null;
      }
    }
  }
  return cloneGrid(grid);
}

/**
 * Solve a sudoku puzzle using logical techniques up to the specified max level,
 * falling back to backtracking if needed.
 */
export function solve(
  puzzle: Grid,
  maxTechnique: SolveTechnique = "backtracking"
): SolveResult {
  const grid = cloneGrid(puzzle);
  const steps: SolveStep[] = [];
  const techniquesUsed = new Set<SolveTechnique>();

  const techniqueOrder: SolveTechnique[] = [
    "naked_single",
    "hidden_single",
    "naked_pair",
    "hidden_pair",
    "pointing_pair",
    "naked_triple",
    "hidden_triple",
    "box_line_reduction",
    "x_wing",
    "swordfish",
    "backtracking",
  ];

  const maxIdx = techniqueOrder.indexOf(maxTechnique);

  let progress = true;
  while (progress) {
    progress = false;
    const candidates = getCandidates(grid);

    // Check if solved
    let emptyCells = 0;
    for (let r = 0; r < 9; r++)
      for (let c = 0; c < 9; c++) if (grid[r][c] === 0) emptyCells++;
    if (emptyCells === 0) {
      return { solved: true, solution: grid, steps, techniquesUsed };
    }

    // Check for contradictions
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (grid[r][c] === 0 && candidates[r][c].length === 0) {
          return { solved: false, solution: null, steps, techniquesUsed };
        }
      }
    }

    // Try techniques in order
    if (maxIdx >= 0 && findNakedSingles(grid, candidates, steps)) {
      techniquesUsed.add("naked_single");
      progress = true;
      continue;
    }
    if (maxIdx >= 1 && findHiddenSingles(grid, candidates, steps)) {
      techniquesUsed.add("hidden_single");
      progress = true;
      continue;
    }
    if (maxIdx >= 2 && findNakedPairs(candidates)) {
      techniquesUsed.add("naked_pair");
      progress = true;
      continue;
    }
    if (maxIdx >= 3 && findHiddenPairs(candidates)) {
      techniquesUsed.add("hidden_pair");
      progress = true;
      continue;
    }
    if (maxIdx >= 4 && findPointingPairs(candidates)) {
      techniquesUsed.add("pointing_pair");
      progress = true;
      continue;
    }
    if (maxIdx >= 5 && findNakedTriples(candidates)) {
      techniquesUsed.add("naked_triple");
      progress = true;
      continue;
    }
    if (maxIdx >= 6) {
      // hidden triples — skip for now, covered by naked triples + backtracking
    }
    if (maxIdx >= 7 && findBoxLineReduction(candidates)) {
      techniquesUsed.add("box_line_reduction");
      progress = true;
      continue;
    }
    if (maxIdx >= 8 && findXWing(candidates)) {
      techniquesUsed.add("x_wing");
      progress = true;
      continue;
    }
    if (maxIdx >= 9 && findSwordfish(candidates)) {
      techniquesUsed.add("swordfish");
      progress = true;
      continue;
    }
  }

  // Check if solved
  let emptyCells = 0;
  for (let r = 0; r < 9; r++)
    for (let c = 0; c < 9; c++) if (grid[r][c] === 0) emptyCells++;
  if (emptyCells === 0) {
    return { solved: true, solution: grid, steps, techniquesUsed };
  }

  // Fall back to backtracking if allowed
  if (maxTechnique === "backtracking") {
    techniquesUsed.add("backtracking");
    const solution = solveWithBacktracking(cloneGrid(grid));
    return {
      solved: solution !== null,
      solution,
      steps,
      techniquesUsed,
    };
  }

  return { solved: false, solution: null, steps, techniquesUsed };
}

/**
 * Count the number of solutions a puzzle has (up to limit).
 */
export function countSolutions(puzzle: Grid, limit: number = 2): number {
  const grid = cloneGrid(puzzle);
  let count = 0;

  function backtrack(): boolean {
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (grid[r][c] === 0) {
          const cands = getCandidates(grid);
          for (const val of cands[r][c]) {
            grid[r][c] = val as CellValue;
            if (backtrack()) return true;
            grid[r][c] = 0;
          }
          return false;
        }
      }
    }
    count++;
    return count >= limit;
  }

  backtrack();
  return count;
}

/**
 * Get the next hint for a puzzle given the current board state.
 */
export function getHint(
  _puzzle: Grid,
  currentBoard: Grid,
  solution: Grid
): SolveStep | null {
  // Find the first empty cell that we can give a hint for
  const result = solve(currentBoard, "swordfish");
  if (result.steps.length > 0) {
    return result.steps[0];
  }

  // Fallback: find any empty cell and give its solution value
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (currentBoard[r][c] === 0) {
        return {
          technique: "backtracking",
          row: r,
          col: c,
          value: solution[r][c],
          description: `Try ${solution[r][c]} in R${r + 1}C${c + 1}`,
        };
      }
    }
  }
  return null;
}
