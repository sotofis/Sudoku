import { createContext, useContext, useReducer, type ReactNode } from "react";
import type { GameState, GameAction, CellValue, Grid, NotesGrid } from "../types";
import { isCorrectPlacement, getPeerCells, isBoardComplete } from "../engine/validator";
import { getHint } from "../engine/solver";

function createEmptyNotes(): NotesGrid {
  return Array.from({ length: 9 }, () =>
    Array.from({ length: 9 }, () => [] as number[])
  );
}

function createInitialState(): GameState {
  const emptyGrid: Grid = Array.from({ length: 9 }, () =>
    Array(9).fill(0)
  ) as Grid;
  return {
    mode: "classic",
    difficulty: "easy",
    puzzle: emptyGrid,
    board: emptyGrid,
    solution: emptyGrid,
    notes: createEmptyNotes(),
    selectedCell: null,
    notesMode: false,
    history: [],
    redoStack: [],
    mistakes: 0,
    elapsedSeconds: 0,
    isPaused: false,
    isComplete: false,
    startedAt: new Date().toISOString(),
  };
}

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "NEW_GAME": {
      return {
        mode: action.mode,
        difficulty: action.difficulty,
        puzzle: action.puzzle,
        board: action.puzzle.map((row) => [...row]) as Grid,
        solution: action.solution,
        notes: createEmptyNotes(),
        selectedCell: null,
        notesMode: false,
        history: [],
        redoStack: [],
        mistakes: 0,
        elapsedSeconds: 0,
        isPaused: false,
        isComplete: false,
        startedAt: new Date().toISOString(),
      };
    }

    case "SET_GAME":
      return { ...action.game };

    case "SELECT_CELL":
      if (state.isComplete || state.isPaused) return state;
      return { ...state, selectedCell: [action.row, action.col] };

    case "PLACE_NUMBER": {
      if (!state.selectedCell || state.isComplete || state.isPaused) return state;
      const [row, col] = state.selectedCell;
      if (state.puzzle[row][col] !== 0) return state; // Can't overwrite givens

      if (state.notesMode) {
        // Toggle note
        const newNotes = state.notes.map((r) => r.map((c) => [...c]));
        const cellNotes = newNotes[row][col];
        const idx = cellNotes.indexOf(action.value);
        if (idx >= 0) {
          cellNotes.splice(idx, 1);
        } else {
          cellNotes.push(action.value);
          cellNotes.sort();
        }
        return {
          ...state,
          notes: newNotes,
          history: [
            ...state.history,
            {
              row,
              col,
              prevValue: state.board[row][col],
              newValue: state.board[row][col],
              prevNotes: [...state.notes[row][col]],
              newNotes: [...cellNotes],
              autoRemovedNotes: [],
            },
          ],
          redoStack: [],
        };
      }

      // Place number
      const prevValue = state.board[row][col];
      const newBoard = state.board.map((r) => [...r]) as Grid;
      newBoard[row][col] = action.value;

      // Check if correct
      let newMistakes = state.mistakes;
      if (!isCorrectPlacement(state.solution, row, col, action.value)) {
        newMistakes++;
      }

      // Auto-remove notes from peers
      const autoRemovedNotes: { row: number; col: number; notes: number[] }[] = [];
      const newNotes = state.notes.map((r) => r.map((c) => [...c]));
      // Clear notes on the placed cell
      const prevCellNotes = [...newNotes[row][col]];
      newNotes[row][col] = [];

      const peers = getPeerCells(row, col);
      for (const [pr, pc] of peers) {
        const idx = newNotes[pr][pc].indexOf(action.value);
        if (idx >= 0) {
          autoRemovedNotes.push({
            row: pr,
            col: pc,
            notes: [action.value],
          });
          newNotes[pr][pc].splice(idx, 1);
        }
      }

      const isComplete = isBoardComplete(newBoard);

      return {
        ...state,
        board: newBoard,
        notes: newNotes,
        mistakes: newMistakes,
        isComplete,
        history: [
          ...state.history,
          {
            row,
            col,
            prevValue,
            newValue: action.value,
            prevNotes: prevCellNotes,
            newNotes: [],
            autoRemovedNotes,
          },
        ],
        redoStack: [],
      };
    }

    case "TOGGLE_NOTE": {
      if (!state.selectedCell || state.isComplete || state.isPaused) return state;
      const [row, col] = state.selectedCell;
      if (state.puzzle[row][col] !== 0) return state;
      if (state.board[row][col] !== 0) return state; // Can't add notes to filled cell

      const newNotes = state.notes.map((r) => r.map((c) => [...c]));
      const cellNotes = newNotes[row][col];
      const idx = cellNotes.indexOf(action.value);
      if (idx >= 0) {
        cellNotes.splice(idx, 1);
      } else {
        cellNotes.push(action.value);
        cellNotes.sort();
      }

      return {
        ...state,
        notes: newNotes,
        history: [
          ...state.history,
          {
            row,
            col,
            prevValue: state.board[row][col],
            newValue: state.board[row][col],
            prevNotes: [...state.notes[row][col]],
            newNotes: [...cellNotes],
            autoRemovedNotes: [],
          },
        ],
        redoStack: [],
      };
    }

    case "ERASE_CELL": {
      if (!state.selectedCell || state.isComplete || state.isPaused) return state;
      const [row, col] = state.selectedCell;
      if (state.puzzle[row][col] !== 0) return state;

      const prevValue = state.board[row][col];
      const newBoard = state.board.map((r) => [...r]) as Grid;
      newBoard[row][col] = 0;

      const newNotes = state.notes.map((r) => r.map((c) => [...c]));
      const prevNotes = [...newNotes[row][col]];
      newNotes[row][col] = [];

      return {
        ...state,
        board: newBoard,
        notes: newNotes,
        history: [
          ...state.history,
          {
            row,
            col,
            prevValue,
            newValue: 0 as CellValue,
            prevNotes,
            newNotes: [],
            autoRemovedNotes: [],
          },
        ],
        redoStack: [],
      };
    }

    case "TOGGLE_NOTES_MODE":
      return { ...state, notesMode: !state.notesMode };

    case "UNDO": {
      if (state.history.length === 0 || state.isComplete || state.isPaused) return state;
      const entry = state.history[state.history.length - 1];
      const newBoard = state.board.map((r) => [...r]) as Grid;
      newBoard[entry.row][entry.col] = entry.prevValue;

      const newNotes = state.notes.map((r) => r.map((c) => [...c]));
      newNotes[entry.row][entry.col] = [...entry.prevNotes];

      // Restore auto-removed notes
      for (const removed of entry.autoRemovedNotes) {
        for (const note of removed.notes) {
          if (!newNotes[removed.row][removed.col].includes(note)) {
            newNotes[removed.row][removed.col].push(note);
            newNotes[removed.row][removed.col].sort();
          }
        }
      }

      return {
        ...state,
        board: newBoard,
        notes: newNotes,
        history: state.history.slice(0, -1),
        redoStack: [...state.redoStack, entry],
      };
    }

    case "REDO": {
      if (state.redoStack.length === 0 || state.isComplete || state.isPaused) return state;
      const entry = state.redoStack[state.redoStack.length - 1];
      const newBoard = state.board.map((r) => [...r]) as Grid;
      newBoard[entry.row][entry.col] = entry.newValue;

      const newNotes = state.notes.map((r) => r.map((c) => [...c]));
      newNotes[entry.row][entry.col] = [...entry.newNotes];

      // Re-remove auto-removed notes
      for (const removed of entry.autoRemovedNotes) {
        for (const note of removed.notes) {
          newNotes[removed.row][removed.col] = newNotes[removed.row][removed.col].filter(
            (n) => n !== note
          );
        }
      }

      const isComplete = isBoardComplete(newBoard);

      return {
        ...state,
        board: newBoard,
        notes: newNotes,
        isComplete,
        history: [...state.history, entry],
        redoStack: state.redoStack.slice(0, -1),
      };
    }

    case "HINT": {
      if (state.isComplete || state.isPaused) return state;
      const hint = getHint(state.puzzle, state.board, state.solution);
      if (!hint) return state;

      // Select the hinted cell and place the value
      const newBoard = state.board.map((r) => [...r]) as Grid;
      const prevValue = newBoard[hint.row][hint.col];
      newBoard[hint.row][hint.col] = hint.value as CellValue;

      const newNotes = state.notes.map((r) => r.map((c) => [...c]));
      const prevNotes = [...newNotes[hint.row][hint.col]];
      newNotes[hint.row][hint.col] = [];

      // Auto-remove notes from peers
      const autoRemovedNotes: { row: number; col: number; notes: number[] }[] = [];
      const peers = getPeerCells(hint.row, hint.col);
      for (const [pr, pc] of peers) {
        const idx = newNotes[pr][pc].indexOf(hint.value);
        if (idx >= 0) {
          autoRemovedNotes.push({ row: pr, col: pc, notes: [hint.value] });
          newNotes[pr][pc].splice(idx, 1);
        }
      }

      const isComplete = isBoardComplete(newBoard);

      return {
        ...state,
        board: newBoard,
        notes: newNotes,
        selectedCell: [hint.row, hint.col],
        isComplete,
        history: [
          ...state.history,
          {
            row: hint.row,
            col: hint.col,
            prevValue,
            newValue: hint.value as CellValue,
            prevNotes,
            newNotes: [],
            autoRemovedNotes,
          },
        ],
        redoStack: [],
      };
    }

    case "PAUSE":
      return { ...state, isPaused: true };

    case "RESUME":
      return { ...state, isPaused: false };

    case "TICK":
      if (state.isPaused || state.isComplete) return state;
      return { ...state, elapsedSeconds: state.elapsedSeconds + 1 };

    default:
      return state;
  }
}

interface GameContextType {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
}

const GameContext = createContext<GameContextType | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(gameReducer, createInitialState());

  return (
    <GameContext.Provider value={{ state, dispatch }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGameContext() {
  const context = useContext(GameContext);
  if (!context) throw new Error("useGameContext must be used within GameProvider");
  return context;
}
