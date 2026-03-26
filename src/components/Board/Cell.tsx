import { memo } from "react";

interface CellProps {
  row: number;
  col: number;
  value: number;
  isGiven: boolean;
  isSelected: boolean;
  isPeer: boolean;
  isSameNumber: boolean;
  isConflict: boolean;
  notes: number[];
  onClick: (row: number, col: number) => void;
}

export const Cell = memo(function Cell({
  row,
  col,
  value,
  isGiven,
  isSelected,
  isPeer,
  isSameNumber,
  isConflict,
  notes,
  onClick,
}: CellProps) {
  const isThickRight = col === 2 || col === 5;
  const isThickBottom = row === 2 || row === 5;

  const borderClasses = [
    col % 3 === 0 ? "border-l-[2px] border-l-ink/70" : "border-l border-l-ink/10",
    row % 3 === 0 ? "border-t-[2px] border-t-ink/70" : "border-t border-t-ink/10",
    col === 8 ? "border-r-[2px] border-r-ink/70" : isThickRight ? "border-r-[2px] border-r-ink/70" : "",
    row === 8 ? "border-b-[2px] border-b-ink/70" : isThickBottom ? "border-b-[2px] border-b-ink/70" : "",
  ].join(" ");

  let bgClass = "bg-cream";
  if (isSelected) bgClass = "bg-selected";
  else if (isConflict) bgClass = "bg-rose-light animate-conflict";
  else if (isSameNumber) bgClass = "bg-same";
  else if (isPeer) bgClass = "bg-peer";

  return (
    <button
      className={`
        aspect-square flex items-center justify-center
        ${borderClasses} ${bgClass}
        cursor-pointer select-none
        transition-colors duration-150 ease-out
        focus:outline-none focus:ring-1 focus:ring-amber/50 focus:ring-inset
        relative
      `}
      onClick={() => onClick(row, col)}
      aria-label={`Row ${row + 1}, Column ${col + 1}${value ? `, value ${value}` : ", empty"}${isGiven ? ", given" : ""}`}
      role="gridcell"
      tabIndex={-1}
    >
      {value !== 0 ? (
        <span
          className={`
            text-[clamp(16px,4.2vw,26px)] leading-none
            ${isGiven
              ? "font-mono font-bold text-ink"
              : "font-mono font-semibold text-teal"
            }
          `}
        >
          {value}
        </span>
      ) : notes.length > 0 ? (
        <div className="grid grid-cols-3 grid-rows-3 w-full h-full p-[2px]">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <span
              key={n}
              className="flex items-center justify-center text-[clamp(6px,1.4vw,9px)] text-ink-muted/60 font-mono leading-none"
            >
              {notes.includes(n) ? n : ""}
            </span>
          ))}
        </div>
      ) : null}
    </button>
  );
});
