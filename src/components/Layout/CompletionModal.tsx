import type { Mode } from "../../types";
import { formatTime } from "../../utils/formatting";

interface CompletionModalProps {
  mode: Mode;
  timeSeconds: number;
  mistakes: number;
  difficulty: string;
  isPersonalBest: boolean;
  streak?: number;
  onNewPuzzle: () => void;
  onHome: () => void;
}

export function CompletionModal({
  mode,
  timeSeconds,
  mistakes,
  difficulty,
  isPersonalBest,
  streak,
  onNewPuzzle,
  onHome,
}: CompletionModalProps) {
  const isZen = mode === "zen";

  return (
    <div className="fixed inset-0 bg-ink/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-cream rounded-2xl shadow-[0_8px_40px_rgba(26,26,46,0.15)] p-8 max-w-sm w-full text-center border border-ivory-dark animate-modal">
        <div className="font-display text-5xl mb-2 text-amber">*</div>
        <h2 className="font-display text-3xl font-bold text-ink mb-1">
          Complete
        </h2>
        <p className="font-display text-base italic text-ink-muted mb-8">beautifully solved</p>

        {!isZen && (
          <div className="space-y-3 mb-8">
            <div className="flex justify-between items-baseline px-2">
              <span className="text-sm text-ink-muted font-light">Time</span>
              <span className="font-mono font-semibold text-ink text-lg tracking-wide">
                {formatTime(timeSeconds)}
              </span>
            </div>
            <div className="h-px bg-ink/5" />
            <div className="flex justify-between items-baseline px-2">
              <span className="text-sm text-ink-muted font-light">Mistakes</span>
              <span className="font-mono font-semibold text-ink text-lg">{mistakes}</span>
            </div>
            <div className="h-px bg-ink/5" />
            <div className="flex justify-between items-baseline px-2">
              <span className="text-sm text-ink-muted font-light">Difficulty</span>
              <span className="text-sm font-semibold text-ink capitalize">{difficulty}</span>
            </div>
            {isPersonalBest && (
              <div className="bg-amber-light text-amber font-semibold text-sm py-2.5 px-4 rounded-lg mt-4 border border-amber/20">
                New Personal Best
              </div>
            )}
            {mode === "daily" && streak !== undefined && streak > 0 && (
              <div className="bg-sage-light text-sage font-semibold text-sm py-2.5 px-4 rounded-lg border border-sage/20">
                {streak} day streak
              </div>
            )}
          </div>
        )}

        <div className="flex gap-3 mt-6">
          <button
            onClick={onHome}
            className="flex-1 py-3 px-4 rounded-xl border border-ink/10 text-ink-muted font-medium text-sm hover:bg-ivory-dark transition-colors duration-200"
          >
            Home
          </button>
          <button
            onClick={onNewPuzzle}
            className="flex-1 py-3 px-4 rounded-xl bg-ink text-cream font-medium text-sm hover:bg-ink-light transition-colors duration-200"
          >
            New Puzzle
          </button>
        </div>
      </div>
    </div>
  );
}
