# Sudoku Web App — Design Spec

## Context

Build a publish-ready Sudoku web application from scratch. The app targets browsers (desktop + mobile responsive), features 4 game modes, 5 difficulty levels, full helper tooling, and local persistence with export/import. Clean, minimal aesthetic. No backend required.

## Tech Stack

- **React (latest stable) + TypeScript** — component-based UI with type safety
- **Vite** — fast dev server and optimized production builds
- **Tailwind CSS** — utility-first styling for clean, minimal aesthetic
- **React Context + useReducer** — state management (game state context + settings/stats context)
- **react-router-dom v6** — client-side routing with hash routing (`HashRouter`) for static hosting compatibility
- **LocalStorage** — persistence for game state, stats, and settings
- **Vitest** — unit testing for the puzzle engine

## Core Types

```typescript
type Mode = "classic" | "timed" | "zen" | "daily";
type Difficulty = "easy" | "medium" | "hard" | "expert" | "evil";

// 0 = empty, 1-9 = digit
type CellValue = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
type Grid = CellValue[][];          // 9x9
type Notes = Set<number>[][];       // 9x9, each cell has a Set of candidates

interface GameState {
  mode: Mode;
  difficulty: Difficulty;
  puzzle: Grid;                     // Original puzzle (givens)
  board: Grid;                      // Current board state
  solution: Grid;                   // Complete solution (for validation)
  notes: Notes;
  selectedCell: [number, number] | null;  // [row, col]
  notesMode: boolean;
  history: HistoryEntry[];          // Undo stack
  redoStack: HistoryEntry[];        // Redo stack
  mistakes: number;
  elapsedSeconds: number;
  isPaused: boolean;
  isComplete: boolean;
  startedAt: string;                // ISO timestamp
}

interface HistoryEntry {
  row: number;
  col: number;
  prevValue: CellValue;
  newValue: CellValue;
  prevNotes: number[];              // Serialized set
  newNotes: number[];
  autoRemovedNotes: { row: number; col: number; notes: number[] }[];
}

interface ModeStats {
  gamesPlayed: number;
  gamesCompleted: number;
  bestTimeSeconds: number | null;
  totalTimeSeconds: number;
  totalMistakes: number;
}

interface DailyCompletion {
  difficulty: Difficulty;
  timeSeconds: number;
  mistakes: number;
  completedAt: string;              // ISO timestamp
}

interface UserSettings {
  errorHighlighting: boolean;       // default: true
  autoRemoveNotes: boolean;         // default: true
  timerVisible: boolean;            // default: true — applies to Classic only. Timed always shows, Zen never shows.
  sameNumberHighlight: boolean;     // default: true
  peerHighlight: boolean;           // default: true (row/col/box)
}

interface StoredData {
  currentGames: Partial<Record<Mode, GameState>>;  // One in-progress game per mode
  stats: Record<Mode, Record<Difficulty, ModeStats>>;
  dailyHistory: Record<string, DailyCompletion[]>;  // "YYYY-MM-DD" -> completions
  settings: UserSettings;
  version: number;                  // Schema version for migrations
}
```

## Project Structure

```
src/
  components/
    Board/           # SudokuBoard, Cell, CellNotes
    Controls/        # NumberPad, ToolBar (undo, redo, notes, hint, erase)
    Timer/           # Timer display component
    Layout/          # Header, Navigation, Modal, CompletionModal
    Stats/           # StatsDisplay, DailyCalendar
  engine/            # Pure logic, zero React dependencies
    generator.ts     # Puzzle generation via backtracking (runs in Web Worker)
    solver.ts        # Constraint-based solver (all techniques)
    validator.ts     # Solution validation, conflict detection
    difficulty.ts    # Difficulty grading based on required techniques
    seed.ts          # Seeded PRNG (mulberry32) for daily puzzles
    worker.ts        # Web Worker entry point for generation
  hooks/
    useGame.ts       # Game state management hook
    useTimer.ts      # Timer logic (start, stop, pause, resume)
    usePersistence.ts # LocalStorage read/write
    useKeyboard.ts   # Keyboard navigation and input
    usePuzzleWorker.ts # Hook to communicate with generation Web Worker
  contexts/
    GameContext.tsx   # Current game state (board, notes, history, mode)
    AppContext.tsx    # Settings, stats, daily puzzle state
  pages/
    Home.tsx         # Mode selection screen
    Game.tsx         # Active game screen
    Stats.tsx        # Statistics and history
    Settings.tsx     # User preferences
  utils/
    formatting.ts    # Time formatting, date helpers
    storage.ts       # LocalStorage abstraction + export/import
  types/
    index.ts         # All TypeScript type definitions
```

## Navigation & Routing

**Router:** `react-router-dom` with `HashRouter` (works on static hosts without server config).

**Routes:**
- `#/` — Home (mode selection)
- `#/play/:mode` — Difficulty selection, then game. If a saved game exists for this mode, offer to resume.
- `#/play/:mode/:difficulty` — Active game screen
- `#/stats` — Statistics overview
- `#/settings` — User preferences

**Navigation flow:**
- Home shows 4 mode cards (Classic, Timed, Zen, Daily)
- Tapping a mode navigates to difficulty selection (inline or as a sub-screen)
- For Daily mode, difficulty selection shows today's completion status per level
- Back button in top bar navigates to parent route
- If a game is in progress and user navigates away, game state auto-saves

**Home screen layout:**
```
┌────────────────────────────────────┐
│           SUDOKU                   │  App title
├────────────────────────────────────┤
│                                    │
│   ┌──────────┐  ┌──────────┐     │
│   │ Classic  │  │  Timed   │     │  Mode cards
│   │          │  │Challenge │     │  (2x2 grid)
│   └──────────┘  └──────────┘     │
│   ┌──────────┐  ┌──────────┐     │
│   │   Zen    │  │  Daily   │     │
│   │          │  │  Puzzle  │     │
│   └──────────┘  └──────────┘     │
│                                    │
│  [Resume Game] (if one exists)     │  Resume banner
├────────────────────────────────────┤
│    Stats          Settings         │  Bottom nav
└────────────────────────────────────┘
```

## Puzzle Engine

### Generator (runs in Web Worker)

Puzzle generation runs in a **Web Worker** to avoid blocking the UI thread, especially for Expert/Evil puzzles which may take 1-5 seconds.

1. Fill a complete valid 9x9 grid using randomized backtracking
2. Remove cells one at a time in random order
3. After each removal, verify: (a) unique solution, (b) solvable within target difficulty technique set
4. Stop when target difficulty threshold is reached
5. Worker posts back: `{ puzzle, solution, difficulty }`

**PRNG discipline for Daily puzzles:** ALL randomness in the generation pipeline (cell fill order, removal order, backtracking choices) MUST use the seeded PRNG. No calls to `Math.random()` anywhere in the daily puzzle path. The seed is derived from `"daily-{YYYY-MM-DD}-{difficulty}"`.

**Error handling:** If generation takes >10 seconds, the worker retries with relaxed constraints (allow one fewer technique level). After 3 retries, fall back to a simpler puzzle and log a warning. The UI shows a spinner with "Generating puzzle..." during generation.

### Difficulty Levels

| Level  | Givens  | Required Techniques                                    |
|--------|---------|-------------------------------------------------------|
| Easy   | 35-40   | Naked singles only                                     |
| Medium | 30-35   | + Hidden singles                                       |
| Hard   | 25-30   | + Naked/hidden pairs, pointing pairs                   |
| Expert | 22-27   | + Naked/hidden triples, box/line reduction              |
| Evil   | 20-25   | + X-Wing, Swordfish, or requires trial-and-error        |

### Solver

Implements solving techniques in order of complexity:
1. Naked singles
2. Hidden singles
3. Naked pairs / hidden pairs / pointing pairs
4. Naked triples / hidden triples / box-line reduction
5. X-Wing / Swordfish
6. Backtracking (trial-and-error fallback)

Serves dual purpose:
- **Validation:** Confirms generated puzzles are solvable at claimed difficulty and have a unique solution
- **Hint system:** Identifies the next logical step

### Daily Puzzle

- Seeded PRNG (`mulberry32`) with seed string `"daily-{YYYY-MM-DD}-{difficulty}"`
- Same date + difficulty = same puzzle for all users
- Calendar view tracks which days have been completed

## Game Modes

### Classic
- Select difficulty, get a random puzzle
- Timer runs, visible by default (configurable in settings)
- Can pause — board is hidden behind overlay ("Game Paused — tap to resume")
- Stats tracked: time, mistakes

### Timed Challenge
- Select difficulty, race the clock
- Timer is always visible and prominent (settings cannot hide it)
- Cannot pause — leaving the game counts as abandonment
- Personal best tracked per difficulty
- Completion screen shows time + comparison to personal best

### Zen
- Select difficulty, no timer visible, no scoring shown
- No mistake counter shown during play (still tracked internally)
- Relaxed visual feedback: soft pulse animation on completion
- Can pause (board hidden)

### Daily Puzzle
- One puzzle per difficulty per day (date-seeded)
- Difficulty selection shows checkmarks for today's completions
- Calendar view: month grid, each day shows completion status
- Streak counter: consecutive days with at least one completion
- Cannot regenerate — same puzzle all day

## Game Screen Layout

```
┌────────────────────────────────────┐
│  ← Back      [Mode]      00:00    │  Top bar
├────────────────────────────────────┤
│           Mistakes: 0              │  Info bar (hidden in Zen)
├────────────────────────────────────┤
│                                    │
│          9x9 Sudoku Grid           │  Main board
│                                    │
├────────────────────────────────────┤
│   1   2   3   4   5   6   7   8   9   │  Number pad
├────────────────────────────────────┤
│  Notes  Undo  Redo  Hint  Erase   │  Tool bar
└────────────────────────────────────┘
```

### Completion Screen (modal overlay)

```
┌────────────────────────────────────┐
│         Puzzle Complete!           │
│                                    │
│   Time:       03:42                │
│   Mistakes:   2                    │
│   Difficulty: Hard                 │
│   [Personal Best! / New Record!]   │  (if applicable)
│                                    │
│   [New Puzzle]    [Home]           │
└────────────────────────────────────┘
```

For Daily mode, also shows streak count. For Zen mode, shows only "Puzzle Complete!" with a soft animation and [Home] button.

### Pause Overlay

```
┌────────────────────────────────────┐
│                                    │
│          Game Paused               │
│                                    │
│        Tap to Resume               │
│                                    │
│        [Quit Game]                 │
└────────────────────────────────────┘
```

Board is fully hidden to prevent "pause and study" exploiting.

## Interaction Model

### Touch/Mouse
- Tap/click cell to select (highlighted with row/col/box emphasis)
- Tap number to place or toggle note
- Tap tools to activate (notes toggle, undo, redo, hint, erase)

### Keyboard (desktop)
- **Arrow keys** — navigate between cells
- **1-9** — place number (or toggle note if notes mode active)
- **N** — toggle notes mode
- **Ctrl+Z** — undo
- **Ctrl+Y / Ctrl+Shift+Z** — redo
- **H** — hint
- **Delete / Backspace** — erase cell
- **Escape** — deselect / back
- **Space** — pause/resume

### Visual Feedback
- **Selected cell:** highlighted background
- **Same number highlight:** when a cell with "5" is selected, all other 5s on the board glow
- **Row/col/box highlight:** subtle background on the selected cell's row, column, and box
- **Conflict highlight:** red flash on conflicting cells when a wrong number is placed
- **Notes auto-removal:** when a number is placed, that candidate is removed from all peer cells' notes

## Helper Features

- **Pencil marks / notes:** Toggle per cell, multiple candidates, visually distinct from placed numbers (small gray digits in a 3x3 mini-grid within the cell)
- **Error highlighting:** Immediate feedback when a placed number conflicts — the conflicting cells' numbers turn red briefly. Configurable on/off in settings.
- **Undo / Redo:** Full history stack, unlimited depth. Each entry captures cell value change and any auto-removed notes (so undo restores notes too).
- **Hints:** Highlights the target cell in yellow and shows a toast: "Try [technique name] — look at row/col/box N". Does NOT auto-fill. For Easy/Medium, hints are descriptive. For Hard+, hints name the technique. Limited to solver's current technique set — if the solver used backtracking, hints say "This requires advanced logic — try candidates."
- **Auto-remove notes:** When placing a number, automatically clears that candidate from all cells in the same row, column, and box. Undo restores removed notes.
- **Mistake counter:** Increments when a placed number doesn't match the solution. Visible in Classic and Timed modes. Hidden in Zen (tracked internally).

## Statistics & Persistence

### Stats Tracked

**Per mode, per difficulty (`ModeStats`):**
- Games played / completed → derive win rate
- Best time / total time → derive average time
- Total mistakes → derive average mistakes per game

**Daily-specific (`dailyHistory`):**
- Canonical record per date per difficulty: time, mistakes, completion timestamp
- Streak: derived by scanning dailyHistory for consecutive dates with at least one completion

Stats and dailyHistory are independent — no duplication. `stats["daily"][difficulty]` aggregates lifetime daily stats. `dailyHistory["2026-03-26"]` records today's specific completions.

### LocalStorage Schema

See `StoredData` in Core Types section. Key design decisions:
- **`currentGames`** is a partial record keyed by mode — supports one in-progress game per mode simultaneously
- **`version`** enables future schema migrations
- Maximum LocalStorage usage: ~1MB (well within 5MB browser limit)

### Export / Import
- **Export:** Download all `StoredData` as `sudoku-backup-YYYY-MM-DD.json`
- **Import:** Upload JSON, validate against `StoredData` schema (check version, required fields). **Replace-only** — imported data fully replaces current data. User is warned before import.

### Error Handling for Persistence
- If LocalStorage is full: warn user, suggest export + clear old game data
- If stored data is corrupted (JSON parse fails): reset to defaults, warn user
- If imported file has wrong schema: reject with descriptive error message

### Settings
- Error highlighting: on/off (default: on)
- Auto-remove notes: on/off (default: on)
- Timer visibility: on/off (default: on) — applies to Classic only
- Same-number highlighting: on/off (default: on)
- Row/col/box highlighting: on/off (default: on)

## Visual Design

**Aesthetic:** Clean and minimal. Generous white space, subtle shadows, modern sans-serif typography (system font stack: `-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`).

**Color palette (light theme only — explicit scope decision: no dark mode in v1):**
- Background: `#FAFAFA` (very light gray)
- Card/surface: `#FFFFFF`
- Grid lines (thin): `#D1D5DB`
- Grid lines (thick, 3x3 borders): `#1F2937`
- Selected cell: `#DBEAFE` (soft blue)
- Peer highlight: `#EFF6FF` (very light blue)
- Same-number highlight: `#BFDBFE` (light blue)
- Conflict: `#FCA5A5` (soft red) with fade animation
- Given numbers: `#111827` (near black), font-weight bold
- Player numbers: `#1D4ED8` (dark blue)
- Notes: `#9CA3AF` (gray), small font
- Primary accent: `#2563EB` (blue) for buttons and active states
- Success: `#10B981` (green) for completion

**Responsive:** Works on mobile (320px+) up to desktop (1440px). Grid scales proportionally using CSS `aspect-ratio: 1` and percentage-based sizing. Number pad and toolbar layout adapts: side-by-side on desktop, stacked on mobile.

**Accessibility:**
- Grid cells have `role="gridcell"` with `aria-label` describing position and value (e.g., "Row 3, Column 5, value 7" or "Row 3, Column 5, empty")
- `aria-live="polite"` region announces conflicts and completion
- Focus ring visible on all interactive elements
- All keyboard shortcuts documented in Settings
- Color is never the sole indicator — conflicts also use animation/icon

## Completion & Polish

- Subtle animation on puzzle completion (cells light up in a wave pattern, 50ms stagger)
- Smooth transitions between screens (fade, 200ms)
- Loading spinner with "Generating puzzle..." during Web Worker generation
- PWA-ready: `<meta>` tags for mobile web app, proper `<title>`, favicon

## Verification Plan

1. **Unit tests (Vitest)** for engine:
   - Generator produces valid 9x9 grids with unique solutions
   - Solver finds correct solutions for known puzzles
   - Difficulty grading matches expected technique requirements
   - Seeded PRNG produces identical puzzles for same seed
2. **Integration tests:**
   - Game flow: start puzzle → place numbers → complete → stats update
   - Undo/redo stack maintains consistency
   - Notes auto-removal works correctly
3. **Manual test matrix:** Each mode x each difficulty — generate, play, complete, verify stats
4. **Keyboard navigation:** All shortcuts work, arrow navigation wraps correctly
5. **Persistence:** Close browser, reopen, verify game resumes and stats persist
6. **Daily puzzle determinism:** Same date string produces identical puzzle across runs
7. **Responsive:** Test at 375px (mobile) and 1280px (desktop)
8. **Export/Import:** Export → clear storage → import → verify full restoration
9. **Error cases:** Full LocalStorage, corrupted data, invalid import file
