/**
 * Format seconds into MM:SS or HH:MM:SS.
 */
export function formatTime(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/**
 * Capitalize first letter of a string.
 */
export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Format a difficulty label for display.
 */
export function formatDifficulty(difficulty: string): string {
  return capitalize(difficulty);
}

/**
 * Format a mode label for display.
 */
export function formatMode(mode: string): string {
  switch (mode) {
    case "classic": return "Classic";
    case "timed": return "Timed Challenge";
    case "zen": return "Zen";
    case "daily": return "Daily Puzzle";
    default: return capitalize(mode);
  }
}

/**
 * Get today's date as YYYY-MM-DD.
 */
export function todayString(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
