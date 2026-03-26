import { useCallback, useMemo } from "react";
import type { CellValue } from "../../types";
import { useGameContext } from "../../contexts/GameContext";

export function NumberPad() {
  const { state, dispatch } = useGameContext();
  const { board, notesMode, isComplete, isPaused } = state;

  const counts = useMemo(() => {
    const c: Record<number, number> = {};
    for (let v = 1; v <= 9; v++) {
      let count = 0;
      for (let r = 0; r < 9; r++) {
        for (let col = 0; col < 9; col++) {
          if (board[r][col] === v) count++;
        }
      }
      c[v] = 9 - count;
    }
    return c;
  }, [board]);

  const handleNumber = useCallback(
    (num: number) => {
      if (isComplete || isPaused) return;
      if (notesMode) {
        dispatch({ type: "TOGGLE_NOTE", value: num });
      } else {
        dispatch({ type: "PLACE_NUMBER", value: num as CellValue });
      }
    },
    [dispatch, notesMode, isComplete, isPaused]
  );

  return (
    <div className="grid grid-cols-9 gap-1.5 w-full max-w-[460px] mx-auto">
      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => {
        const depleted = counts[num] === 0 && !notesMode;
        return (
          <button
            key={num}
            onClick={() => handleNumber(num)}
            disabled={depleted}
            className={`
              aspect-[3/4] rounded-lg flex flex-col items-center justify-center gap-0.5
              font-mono text-[clamp(18px,4.5vw,24px)] font-bold
              transition-all duration-150 ease-out
              ${depleted
                ? "bg-ivory-dark/60 text-ink-muted/30 cursor-default"
                : "bg-cream text-ink border border-ivory-dark/80 hover:border-amber/50 hover:bg-amber-light/40 active:scale-95 cursor-pointer shadow-[0_1px_3px_rgba(26,26,46,0.06)]"
              }
            `}
            aria-label={`${notesMode ? "Toggle note" : "Place"} ${num}`}
          >
            <span>{num}</span>
            {counts[num] > 0 && (
              <span className="text-[clamp(7px,1.2vw,9px)] text-ink-muted/50 font-body font-normal leading-none">
                {counts[num]}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
