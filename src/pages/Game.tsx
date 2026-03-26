import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { Difficulty, Mode, CellValue } from "../types";
import { DIFFICULTIES } from "../types";
import { useGameContext } from "../contexts/GameContext";
import { useAppContext } from "../contexts/AppContext";
import { useTimer } from "../hooks/useTimer";
import { useKeyboard } from "../hooks/useKeyboard";
import { usePuzzleWorker } from "../hooks/usePuzzleWorker";
import { SudokuBoard } from "../components/Board/SudokuBoard";
import { NumberPad } from "../components/Controls/NumberPad";
import { ToolBar } from "../components/Controls/ToolBar";
import { Timer } from "../components/Timer/Timer";
import { CompletionModal } from "../components/Layout/CompletionModal";
import { PauseOverlay } from "../components/Layout/PauseOverlay";
import { formatMode, formatDifficulty, todayString } from "../utils/formatting";
import { saveCurrentGame, loadCurrentGame, getStreak, loadData } from "../utils/storage";
import { dailySeed } from "../engine/seed";

const DIFFICULTY_LABELS: Record<Difficulty, { description: string; stars: number }> = {
  easy: { description: "Gentle start", stars: 1 },
  medium: { description: "A fair challenge", stars: 2 },
  hard: { description: "Test your skill", stars: 3 },
  expert: { description: "For the devoted", stars: 4 },
  evil: { description: "Merciless", stars: 5 },
};

export function Game() {
  const { mode: modeParam } = useParams<{ mode: string }>();
  const navigate = useNavigate();
  const mode = modeParam as Mode;
  const { state, dispatch } = useGameContext();
  const { settings, recordGameComplete, recordDailyComplete } = useAppContext();
  const { generating, generate } = usePuzzleWorker();
  const timer = useTimer(0);
  const [difficulty, setDifficulty] = useState<Difficulty | null>(null);
  const [showCompletion, setShowCompletion] = useState(false);
  const prevCompleteRef = useRef(false);
  const gameStartedRef = useRef(false);

  useEffect(() => {
    const saved = loadCurrentGame(mode);
    if (saved && !gameStartedRef.current) {
      dispatch({ type: "SET_GAME", game: saved });
      setDifficulty(saved.difficulty);
      timer.reset(saved.elapsedSeconds);
      if (!saved.isComplete && !saved.isPaused) {
        timer.start();
      }
      gameStartedRef.current = true;
    }
  }, [mode]);

  useEffect(() => {
    if (state.isComplete && !prevCompleteRef.current && gameStartedRef.current) {
      timer.stop();
      setShowCompletion(true);
      if (mode === "daily") {
        recordDailyComplete(todayString(), {
          difficulty: state.difficulty,
          timeSeconds: timer.elapsed,
          mistakes: state.mistakes,
          completedAt: new Date().toISOString(),
        });
      } else {
        recordGameComplete(mode, state.difficulty, timer.elapsed, state.mistakes);
      }
      saveCurrentGame(mode, null);
    }
    prevCompleteRef.current = state.isComplete;
  }, [state.isComplete]);

  useEffect(() => {
    if (gameStartedRef.current && !state.isComplete) {
      const gameToSave = { ...state, elapsedSeconds: timer.elapsed };
      saveCurrentGame(mode, gameToSave);
    }
  }, [state.board, state.notes, state.selectedCell, timer.elapsed]);

  useEffect(() => {
    if (state.isPaused) timer.pause();
  }, [state.isPaused]);

  const startNewGame = useCallback(
    async (diff: Difficulty) => {
      setDifficulty(diff);
      gameStartedRef.current = false;
      const seed = mode === "daily" ? dailySeed(todayString(), diff) : undefined;
      try {
        const { puzzle, solution } = await generate(diff, seed);
        dispatch({ type: "NEW_GAME", puzzle, solution, mode, difficulty: diff });
        timer.reset(0);
        timer.start();
        gameStartedRef.current = true;
        setShowCompletion(false);
      } catch (err) {
        console.error("Failed to generate puzzle:", err);
      }
    },
    [mode, generate, dispatch, timer]
  );

  const handlePause = useCallback(() => {
    if (mode === "timed") return;
    if (state.isPaused) {
      dispatch({ type: "RESUME" });
      timer.resume();
    } else {
      dispatch({ type: "PAUSE" });
      timer.pause();
    }
  }, [state.isPaused, mode, dispatch, timer]);

  const handleResume = useCallback(() => {
    dispatch({ type: "RESUME" });
    timer.resume();
  }, [dispatch, timer]);

  const handleQuit = useCallback(() => {
    timer.stop();
    navigate("/");
  }, [timer, navigate]);

  const handleNavigate = useCallback(
    (dr: number, dc: number) => {
      if (!state.selectedCell) {
        dispatch({ type: "SELECT_CELL", row: 0, col: 0 });
        return;
      }
      const [r, c] = state.selectedCell;
      const nr = Math.max(0, Math.min(8, r + dr));
      const nc = Math.max(0, Math.min(8, c + dc));
      dispatch({ type: "SELECT_CELL", row: nr, col: nc });
    },
    [state.selectedCell, dispatch]
  );

  const handleNumber = useCallback(
    (value: CellValue) => {
      if (state.notesMode) {
        dispatch({ type: "TOGGLE_NOTE", value });
      } else {
        dispatch({ type: "PLACE_NUMBER", value });
      }
    },
    [state.notesMode, dispatch]
  );

  useKeyboard({
    onNavigate: handleNavigate,
    onNumber: handleNumber,
    onToggleNotes: () => dispatch({ type: "TOGGLE_NOTES_MODE" }),
    onUndo: () => dispatch({ type: "UNDO" }),
    onRedo: () => dispatch({ type: "REDO" }),
    onHint: () => dispatch({ type: "HINT" }),
    onErase: () => dispatch({ type: "ERASE_CELL" }),
    onEscape: () => {
      if (state.selectedCell) {
        dispatch({ type: "SELECT_CELL", row: -1, col: -1 });
      } else {
        navigate(-1);
      }
    },
    onPause: handlePause,
    enabled: difficulty !== null && !generating,
  });

  const showTimer = mode === "timed" || (mode === "classic" && settings.timerVisible);

  const isPersonalBest = (() => {
    const data = loadData();
    const stats = data.stats[mode]?.[state.difficulty as keyof typeof data.stats[typeof mode]];
    if (!stats || !stats.bestTimeSeconds) return true;
    return timer.elapsed <= stats.bestTimeSeconds;
  })();

  // Loading state
  if (generating) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center px-4">
        <div className="w-6 h-6 border-2 border-amber border-t-transparent rounded-full mb-4" style={{ animation: 'spin 0.8s linear infinite' }} />
        <p className="font-display text-lg italic text-ink-muted">Crafting your puzzle...</p>
      </div>
    );
  }

  // Difficulty selection
  if (!difficulty || !gameStartedRef.current) {
    return (
      <div className="flex-1 flex flex-col items-center px-6 py-10">
        <button
          onClick={() => navigate("/")}
          className="self-start text-ink-muted hover:text-ink text-sm font-medium transition-colors mb-8"
        >
          &larr; Back
        </button>

        <div className="text-center mb-10 animate-fade-up">
          <h2 className="font-display text-4xl font-bold text-ink mb-1">
            {formatMode(mode)}
          </h2>
          <div className="flex items-center justify-center gap-2">
            <span className="h-px w-6 bg-ink-muted/30" />
            <p className="font-display italic text-ink-muted">choose your challenge</p>
            <span className="h-px w-6 bg-ink-muted/30" />
          </div>
        </div>

        <div className="flex flex-col gap-2.5 w-full max-w-[340px]">
          {DIFFICULTIES.map((diff, idx) => {
            const { description, stars } = DIFFICULTY_LABELS[diff];
            const dailyDone =
              mode === "daily" &&
              loadData().dailyHistory[todayString()]?.some((c) => c.difficulty === diff);

            return (
              <button
                key={diff}
                onClick={() => startNewGame(diff)}
                className={`animate-fade-up stagger-${idx + 1} group bg-cream rounded-xl p-4 text-left
                  border border-ivory-dark/80 hover:border-amber/40
                  shadow-[0_1px_3px_rgba(26,26,46,0.04)]
                  hover:shadow-[0_2px_12px_rgba(26,26,46,0.08)]
                  hover:-translate-y-px
                  transition-all duration-200 flex items-center justify-between`}
              >
                <div>
                  <div className="font-display text-lg font-semibold text-ink group-hover:text-amber transition-colors capitalize">
                    {formatDifficulty(diff)}
                  </div>
                  <div className="text-[12px] text-ink-muted font-light mt-0.5">{description}</div>
                </div>
                <div className="flex items-center gap-3">
                  {dailyDone && (
                    <span className="text-sage text-xs font-semibold">Done</span>
                  )}
                  <div className="flex gap-0.5">
                    {Array.from({ length: 5 }, (_, i) => (
                      <span
                        key={i}
                        className={`w-1.5 h-1.5 rounded-full ${i < stars ? "bg-amber" : "bg-ink/10"}`}
                      />
                    ))}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Active game
  return (
    <div className="flex-1 flex flex-col items-center px-4 py-4 max-w-lg mx-auto w-full">
      {/* Top bar */}
      <div className="flex items-center justify-between w-full max-w-[460px] mb-2">
        <button
          onClick={handleQuit}
          className="text-ink-muted hover:text-ink text-sm font-medium transition-colors"
        >
          &larr;
        </button>
        <div className="text-center">
          <span className="text-[11px] font-medium text-ink-muted tracking-widest uppercase">
            {formatMode(mode)}
          </span>
          <span className="text-ink-muted/30 mx-2">|</span>
          <span className="text-[11px] font-semibold text-ink tracking-widest uppercase">
            {state.difficulty}
          </span>
        </div>
        <div className="min-w-[60px] text-right">
          <Timer seconds={timer.elapsed} visible={showTimer} />
          {!showTimer && <span />}
        </div>
      </div>

      {/* Mistakes */}
      {mode !== "zen" && state.mistakes > 0 && (
        <div className="text-[11px] text-rose font-mono font-medium mb-2 tracking-wider">
          {state.mistakes} {state.mistakes === 1 ? "mistake" : "mistakes"}
        </div>
      )}

      {/* Board */}
      <div className="w-full mb-4">
        <SudokuBoard />
      </div>

      {/* Controls */}
      {!state.isPaused && !state.isComplete && (
        <div className="w-full space-y-3">
          <NumberPad />
          <ToolBar />
          {mode !== "timed" && (
            <div className="flex justify-center pt-1">
              <button
                onClick={handlePause}
                className="text-[11px] text-ink-muted/50 hover:text-ink-muted transition-colors tracking-wider uppercase font-medium"
              >
                Pause
              </button>
            </div>
          )}
        </div>
      )}

      {state.isPaused && !state.isComplete && (
        <PauseOverlay onResume={handleResume} onQuit={handleQuit} />
      )}

      {showCompletion && state.isComplete && (
        <CompletionModal
          mode={mode}
          timeSeconds={timer.elapsed}
          mistakes={state.mistakes}
          difficulty={state.difficulty}
          isPersonalBest={isPersonalBest}
          streak={mode === "daily" ? getStreak().current : undefined}
          onNewPuzzle={() => startNewGame(state.difficulty)}
          onHome={() => navigate("/")}
        />
      )}
    </div>
  );
}
