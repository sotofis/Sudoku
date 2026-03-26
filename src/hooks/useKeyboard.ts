import { useEffect } from "react";
import type { CellValue } from "../types";

interface UseKeyboardOptions {
  onNavigate: (dr: number, dc: number) => void;
  onNumber: (value: CellValue) => void;
  onToggleNotes: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onHint: () => void;
  onErase: () => void;
  onEscape: () => void;
  onPause: () => void;
  enabled: boolean;
}

export function useKeyboard(options: UseKeyboardOptions): void {
  useEffect(() => {
    if (!options.enabled) return;

    const handler = (e: KeyboardEvent) => {
      // Don't capture if user is typing in an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      switch (e.key) {
        case "ArrowUp":
          e.preventDefault();
          options.onNavigate(-1, 0);
          break;
        case "ArrowDown":
          e.preventDefault();
          options.onNavigate(1, 0);
          break;
        case "ArrowLeft":
          e.preventDefault();
          options.onNavigate(0, -1);
          break;
        case "ArrowRight":
          e.preventDefault();
          options.onNavigate(0, 1);
          break;
        case "1":
        case "2":
        case "3":
        case "4":
        case "5":
        case "6":
        case "7":
        case "8":
        case "9":
          e.preventDefault();
          options.onNumber(parseInt(e.key) as CellValue);
          break;
        case "n":
        case "N":
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            options.onToggleNotes();
          }
          break;
        case "z":
        case "Z":
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            if (e.shiftKey) {
              options.onRedo();
            } else {
              options.onUndo();
            }
          }
          break;
        case "y":
        case "Y":
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            options.onRedo();
          }
          break;
        case "h":
        case "H":
          if (!e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            options.onHint();
          }
          break;
        case "Delete":
        case "Backspace":
          e.preventDefault();
          options.onErase();
          break;
        case "Escape":
          e.preventDefault();
          options.onEscape();
          break;
        case " ":
          e.preventDefault();
          options.onPause();
          break;
      }
    };

    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [options]);
}
