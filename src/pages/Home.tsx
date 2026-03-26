import { useNavigate } from "react-router-dom";
import type { Mode } from "../types";
import { loadData, getStreak } from "../utils/storage";

const MODE_CARDS: { mode: Mode; title: string; description: string; accent: string; symbol: string }[] = [
  { mode: "classic", title: "Classic", description: "Traditional puzzle, your pace", accent: "bg-teal/10 text-teal", symbol: "I" },
  { mode: "timed", title: "Timed", description: "Race the clock", accent: "bg-amber/10 text-amber", symbol: "II" },
  { mode: "zen", title: "Zen", description: "No pressure, just flow", accent: "bg-sage/10 text-sage", symbol: "III" },
  { mode: "daily", title: "Daily", description: "Fresh puzzle each day", accent: "bg-rose/10 text-rose", symbol: "IV" },
];

export function Home() {
  const navigate = useNavigate();
  const data = loadData();
  const streak = getStreak();

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-8 md:py-12">
      {/* Header */}
      <div className="text-center mb-8 md:mb-12 animate-fade-up">
        <h1 className="font-display text-6xl md:text-7xl font-bold text-ink tracking-[-0.02em] mb-3">
          Sudoku
        </h1>
        <div className="flex items-center justify-center gap-3">
          <span className="h-px w-8 bg-ink-muted/40" />
          <p className="font-display text-lg italic text-ink-muted">the art of numbers</p>
          <span className="h-px w-8 bg-ink-muted/40" />
        </div>
      </div>

      {/* Mode cards */}
      <div className="grid grid-cols-2 gap-4 w-full max-w-[420px] mb-10">
        {MODE_CARDS.map(({ mode, title, description, accent, symbol }, idx) => {
          const saved = data.currentGames[mode];
          return (
            <button
              key={mode}
              onClick={() => navigate(`/play/${mode}`)}
              className={`animate-fade-up stagger-${idx + 1} group relative bg-cream rounded-2xl p-6 text-left
                border border-ivory-dark/80 hover:border-amber/40
                shadow-[0_1px_3px_rgba(26,26,46,0.04),0_8px_24px_rgba(26,26,46,0.06)]
                hover:shadow-[0_2px_8px_rgba(26,26,46,0.06),0_12px_32px_rgba(26,26,46,0.1)]
                hover:-translate-y-0.5
                transition-all duration-300 ease-out overflow-hidden`}
            >
              {/* Roman numeral watermark */}
              <span className="absolute -right-1 -top-2 font-display text-[64px] font-bold text-ink/[0.03] leading-none select-none">
                {symbol}
              </span>

              <div className={`inline-flex px-2.5 py-1 rounded-md text-[11px] font-semibold tracking-wide uppercase mb-4 ${accent}`}>
                {title}
              </div>
              <div className="font-display text-xl font-semibold text-ink group-hover:text-amber transition-colors duration-300">
                {title}
              </div>
              <div className="text-[13px] text-ink-muted mt-1.5 font-light leading-snug">
                {description}
              </div>
              {saved && (
                <div className="mt-3 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber animate-pulse" />
                  <span className="text-[11px] text-amber font-medium">In progress</span>
                </div>
              )}
              {mode === "daily" && streak.current > 0 && (
                <div className="mt-2 text-[11px] text-rose font-semibold">
                  {streak.current} day streak
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Footer nav */}
      <div className="flex items-center gap-8 animate-fade-up stagger-5">
        <button
          onClick={() => navigate("/stats")}
          className="text-[13px] text-ink-muted hover:text-ink font-medium tracking-wide uppercase transition-colors duration-200"
        >
          Statistics
        </button>
        <span className="w-1 h-1 rounded-full bg-ink-muted/30" />
        <button
          onClick={() => navigate("/settings")}
          className="text-[13px] text-ink-muted hover:text-ink font-medium tracking-wide uppercase transition-colors duration-200"
        >
          Settings
        </button>
      </div>
    </div>
  );
}
