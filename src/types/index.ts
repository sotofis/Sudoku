export type Mode = "classic" | "timed" | "zen" | "daily";
export type Difficulty = "easy" | "medium" | "hard" | "expert" | "evil";

export type CellValue = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
export type Grid = CellValue[][];
export type NotesGrid = number[][][]; // 9x9, each cell is an array of candidate numbers

export interface HistoryEntry {
  row: number;
  col: number;
  prevValue: CellValue;
  newValue: CellValue;
  prevNotes: number[];
  newNotes: number[];
  autoRemovedNotes: { row: number; col: number; notes: number[] }[];
}

export interface GameState {
  mode: Mode;
  difficulty: Difficulty;
  puzzle: Grid;
  board: Grid;
  solution: Grid;
  notes: NotesGrid;
  selectedCell: [number, number] | null;
  notesMode: boolean;
  history: HistoryEntry[];
  redoStack: HistoryEntry[];
  mistakes: number;
  elapsedSeconds: number;
  isPaused: boolean;
  isComplete: boolean;
  startedAt: string;
}

export interface ModeStats {
  gamesPlayed: number;
  gamesCompleted: number;
  bestTimeSeconds: number | null;
  totalTimeSeconds: number;
  totalMistakes: number;
}

export interface DailyCompletion {
  difficulty: Difficulty;
  timeSeconds: number;
  mistakes: number;
  completedAt: string;
}

export interface UserSettings {
  errorHighlighting: boolean;
  autoRemoveNotes: boolean;
  timerVisible: boolean;
  sameNumberHighlight: boolean;
  peerHighlight: boolean;
}

export interface StoredData {
  currentGames: Partial<Record<Mode, GameState>>;
  stats: Record<Mode, Record<Difficulty, ModeStats>>;
  dailyHistory: Record<string, DailyCompletion[]>;
  settings: UserSettings;
  version: number;
}

export type GameAction =
  | { type: "SELECT_CELL"; row: number; col: number }
  | { type: "PLACE_NUMBER"; value: CellValue }
  | { type: "TOGGLE_NOTE"; value: number }
  | { type: "ERASE_CELL" }
  | { type: "TOGGLE_NOTES_MODE" }
  | { type: "UNDO" }
  | { type: "REDO" }
  | { type: "HINT" }
  | { type: "PAUSE" }
  | { type: "RESUME" }
  | { type: "TICK" }
  | { type: "SET_GAME"; game: GameState }
  | { type: "NEW_GAME"; puzzle: Grid; solution: Grid; mode: Mode; difficulty: Difficulty };

export interface PuzzleWorkerMessage {
  type: "generate";
  difficulty: Difficulty;
  seed?: string;
}

export interface PuzzleWorkerResult {
  type: "result";
  puzzle: Grid;
  solution: Grid;
  difficulty: Difficulty;
}

export interface PuzzleWorkerError {
  type: "error";
  message: string;
}

export const DEFAULT_SETTINGS: UserSettings = {
  errorHighlighting: true,
  autoRemoveNotes: true,
  timerVisible: true,
  sameNumberHighlight: true,
  peerHighlight: true,
};

export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard", "expert", "evil"];
export const MODES: Mode[] = ["classic", "timed", "zen", "daily"];

export function createEmptyStats(): Record<Mode, Record<Difficulty, ModeStats>> {
  const stats = {} as Record<Mode, Record<Difficulty, ModeStats>>;
  for (const mode of MODES) {
    stats[mode] = {} as Record<Difficulty, ModeStats>;
    for (const diff of DIFFICULTIES) {
      stats[mode][diff] = {
        gamesPlayed: 0,
        gamesCompleted: 0,
        bestTimeSeconds: null,
        totalTimeSeconds: 0,
        totalMistakes: 0,
      };
    }
  }
  return stats;
}
