import { useState } from "react";
import { useNavigate } from "react-router-dom";
import type { Mode } from "../types";
import { MODES, DIFFICULTIES } from "../types";
import { loadData, getStreak, getDailyHistory } from "../utils/storage";
import { formatTime, formatMode, formatDifficulty, todayString } from "../utils/formatting";

export function Stats() {
  const navigate = useNavigate();
  const [selectedMode, setSelectedMode] = useState<Mode>("classic");
  const data = loadData();
  const streak = getStreak();
  const dailyHistory = getDailyHistory();
  const modeStats = data.stats[selectedMode];

  return (
    <div className="flex-1 flex flex-col items-center px-6 py-10">
      <button
        onClick={() => navigate("/")}
        className="self-start text-ink-muted hover:text-ink text-sm font-medium transition-colors mb-8"
      >
        &larr; Back
      </button>

      <div className="text-center mb-8 animate-fade-up">
        <h2 className="font-display text-4xl font-bold text-ink mb-1">Statistics</h2>
        <p className="font-display italic text-ink-muted">your journey in numbers</p>
      </div>

      {/* Mode selector */}
      <div className="flex gap-1 mb-8 bg-ivory-dark/60 rounded-xl p-1 animate-fade-up stagger-1">
        {MODES.map((m) => (
          <button
            key={m}
            onClick={() => setSelectedMode(m)}
            className={`px-4 py-2 rounded-lg text-[12px] font-semibold tracking-wide uppercase transition-all duration-200 ${
              selectedMode === m
                ? "bg-cream text-ink shadow-sm"
                : "text-ink-muted hover:text-ink"
            }`}
          >
            {m === "timed" ? "Timed" : formatMode(m).split(" ")[0]}
          </button>
        ))}
      </div>

      {/* Streak for daily */}
      {selectedMode === "daily" && (
        <div className="flex gap-10 mb-8 animate-fade-up stagger-2">
          <div className="text-center">
            <div className="font-display text-4xl font-bold text-amber">{streak.current}</div>
            <div className="text-[11px] text-ink-muted tracking-wide uppercase mt-1">Current</div>
          </div>
          <div className="text-center">
            <div className="font-display text-4xl font-bold text-ink-light">{streak.best}</div>
            <div className="text-[11px] text-ink-muted tracking-wide uppercase mt-1">Best</div>
          </div>
        </div>
      )}

      {/* Stats table */}
      <div className="w-full max-w-[480px] bg-cream rounded-xl border border-ivory-dark overflow-hidden animate-fade-up stagger-2">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink/5">
              <th className="text-left p-3.5 text-[11px] text-ink-muted font-medium tracking-wider uppercase">Level</th>
              <th className="text-center p-3.5 text-[11px] text-ink-muted font-medium tracking-wider uppercase">Played</th>
              <th className="text-center p-3.5 text-[11px] text-ink-muted font-medium tracking-wider uppercase">Won</th>
              <th className="text-center p-3.5 text-[11px] text-ink-muted font-medium tracking-wider uppercase">Best</th>
              <th className="text-center p-3.5 text-[11px] text-ink-muted font-medium tracking-wider uppercase">Avg</th>
            </tr>
          </thead>
          <tbody>
            {DIFFICULTIES.map((diff) => {
              const s = modeStats?.[diff];
              if (!s) return null;
              const winRate =
                s.gamesPlayed > 0
                  ? Math.round((s.gamesCompleted / s.gamesPlayed) * 100)
                  : 0;
              const avgTime =
                s.gamesCompleted > 0
                  ? Math.round(s.totalTimeSeconds / s.gamesCompleted)
                  : null;

              return (
                <tr key={diff} className="border-b border-ink/[0.03] last:border-none">
                  <td className="p-3.5 font-medium capitalize text-ink">{formatDifficulty(diff)}</td>
                  <td className="p-3.5 text-center text-ink-muted font-mono">{s.gamesPlayed}</td>
                  <td className="p-3.5 text-center text-ink-muted font-mono">
                    {s.gamesCompleted}
                    {s.gamesPlayed > 0 && (
                      <span className="text-ink-muted/50 text-[10px] ml-1">({winRate}%)</span>
                    )}
                  </td>
                  <td className="p-3.5 text-center font-mono text-ink-muted">
                    {s.bestTimeSeconds ? formatTime(s.bestTimeSeconds) : "—"}
                  </td>
                  <td className="p-3.5 text-center font-mono text-ink-muted">
                    {avgTime ? formatTime(avgTime) : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Daily history */}
      {selectedMode === "daily" && (
        <div className="mt-10 w-full max-w-[480px] animate-fade-up stagger-3">
          <h3 className="font-display text-xl font-semibold text-ink mb-4">Recent</h3>
          <div className="bg-cream rounded-xl border border-ivory-dark p-4 space-y-0">
            {Object.keys(dailyHistory).length === 0 ? (
              <p className="text-sm text-ink-muted/50 text-center py-6 font-light italic">
                No daily puzzles completed yet
              </p>
            ) : (
              Object.keys(dailyHistory)
                .sort()
                .reverse()
                .slice(0, 10)
                .map((date) => {
                  const completions = dailyHistory[date];
                  return (
                    <div
                      key={date}
                      className="flex items-center justify-between py-2.5 border-b border-ink/[0.03] last:border-none"
                    >
                      <span className="text-sm text-ink-light font-mono">
                        {date === todayString() ? "Today" : date}
                      </span>
                      <div className="flex gap-1.5">
                        {completions.map((c, i) => (
                          <span
                            key={i}
                            className="text-[10px] bg-sage-light text-sage px-2 py-0.5 rounded-md capitalize font-medium"
                          >
                            {c.difficulty}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
