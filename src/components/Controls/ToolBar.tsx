import { useGameContext } from "../../contexts/GameContext";

export function ToolBar() {
  const { state, dispatch } = useGameContext();
  const { notesMode, history, redoStack, isComplete, isPaused } = state;
  const disabled = isComplete || isPaused;

  return (
    <div className="flex items-center justify-center gap-1.5 w-full max-w-[460px] mx-auto">
      <ToolButton
        label={notesMode ? "Notes ON" : "Notes"}
        icon={<NotesIcon />}
        active={notesMode}
        onClick={() => dispatch({ type: "TOGGLE_NOTES_MODE" })}
        disabled={disabled}
      />
      <ToolButton
        label="Undo"
        icon={<UndoIcon />}
        onClick={() => dispatch({ type: "UNDO" })}
        disabled={disabled || history.length === 0}
      />
      <ToolButton
        label="Redo"
        icon={<RedoIcon />}
        onClick={() => dispatch({ type: "REDO" })}
        disabled={disabled || redoStack.length === 0}
      />
      <ToolButton
        label="Hint"
        icon={<HintIcon />}
        onClick={() => dispatch({ type: "HINT" })}
        disabled={disabled}
      />
      <ToolButton
        label="Erase"
        icon={<EraseIcon />}
        onClick={() => dispatch({ type: "ERASE_CELL" })}
        disabled={disabled}
      />
    </div>
  );
}

function ToolButton({
  label,
  icon,
  onClick,
  disabled = false,
  active = false,
}: {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  active?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        flex flex-col items-center justify-center gap-1
        px-3 py-2.5 rounded-xl text-[11px] font-medium tracking-wide
        transition-all duration-150 ease-out min-w-[56px]
        ${disabled
          ? "text-ink-muted/30 cursor-default"
          : active
            ? "bg-amber/10 text-amber border border-amber/30 shadow-[0_0_0_1px_rgba(199,123,43,0.1)]"
            : "text-ink-muted hover:text-ink hover:bg-cream cursor-pointer"
        }
      `}
      aria-label={label}
    >
      <span className="w-5 h-5">{icon}</span>
      <span className="leading-none">{label}</span>
    </button>
  );
}

// Minimal SVG icons
function NotesIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
      <path d="M4 5h12M4 10h8M4 15h10" />
    </svg>
  );
}
function UndoIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 8l-3 3 3 3" />
      <path d="M2 11h11a4 4 0 000-8H9" />
    </svg>
  );
}
function RedoIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 8l3 3-3 3" />
      <path d="M18 11H7a4 4 0 010-8h4" />
    </svg>
  );
}
function HintIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10 2a5 5 0 013 9v2H7v-2a5 5 0 013-9z" />
      <path d="M7 16h6M8 18h4" />
    </svg>
  );
}
function EraseIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 10l5-5 9 9-5 5-9-9z" />
      <path d="M8 15l-5-5" />
      <path d="M12 18h6" />
    </svg>
  );
}
