import { useCallback, useMemo } from "react";
import { Cell } from "./Cell";
import { useGameContext } from "../../contexts/GameContext";
import { useAppContext } from "../../contexts/AppContext";
import { getConflictingCells } from "../../engine/validator";

export function SudokuBoard() {
  const { state, dispatch } = useGameContext();
  const { settings } = useAppContext();
  const { board, puzzle, selectedCell, notes, isComplete, isPaused } = state;

  const selectedValue = selectedCell ? board[selectedCell[0]][selectedCell[1]] : 0;

  const conflictCells = useMemo(() => {
    if (!settings.errorHighlighting || !selectedCell) return new Set<string>();
    const [r, c] = selectedCell;
    const val = board[r][c];
    if (val === 0) return new Set<string>();
    const conflicts = getConflictingCells(board, r, c, val);
    return new Set(conflicts.map(([cr, cc]) => `${cr},${cc}`));
  }, [board, selectedCell, settings.errorHighlighting]);

  const handleClick = useCallback(
    (row: number, col: number) => {
      if (!isComplete && !isPaused) {
        dispatch({ type: "SELECT_CELL", row, col });
      }
    },
    [dispatch, isComplete, isPaused]
  );

  if (isPaused) {
    return (
      <div className="aspect-square w-full max-w-[460px] mx-auto bg-ivory-dark rounded-xl flex items-center justify-center shadow-inner">
        <div className="text-center">
          <p className="font-display text-3xl font-semibold text-ink/60 mb-2">Paused</p>
          <p className="text-sm text-ink-muted font-light">Press Space to continue</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="aspect-square w-full max-w-[460px] mx-auto grid grid-cols-9 grid-rows-9 border-[2.5px] border-ink/70 rounded-md overflow-hidden shadow-[0_2px_12px_rgba(26,26,46,0.08),0_0_0_1px_rgba(26,26,46,0.03)]"
      role="grid"
      aria-label="Sudoku board"
    >
      {Array.from({ length: 9 }, (_, row) =>
        Array.from({ length: 9 }, (_, col) => {
          const isGiven = puzzle[row][col] !== 0;
          const isSelected = selectedCell?.[0] === row && selectedCell?.[1] === col;
          const isPeer =
            settings.peerHighlight &&
            selectedCell !== null &&
            !isSelected &&
            (selectedCell[0] === row ||
              selectedCell[1] === col ||
              (Math.floor(selectedCell[0] / 3) === Math.floor(row / 3) &&
                Math.floor(selectedCell[1] / 3) === Math.floor(col / 3)));
          const isSameNumber =
            settings.sameNumberHighlight &&
            selectedValue !== 0 &&
            board[row][col] === selectedValue &&
            !isSelected;
          const isConflict = conflictCells.has(`${row},${col}`);

          return (
            <Cell
              key={`${row}-${col}`}
              row={row}
              col={col}
              value={board[row][col]}
              isGiven={isGiven}
              isSelected={isSelected}
              isPeer={isPeer}
              isSameNumber={isSameNumber}
              isConflict={isConflict}
              notes={notes[row][col]}
              onClick={handleClick}
            />
          );
        })
      )}
    </div>
  );
}
