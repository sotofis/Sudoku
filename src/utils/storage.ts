import type { StoredData, UserSettings, GameState, Mode, DailyCompletion, ModeStats } from "../types";
import { DEFAULT_SETTINGS, createEmptyStats } from "../types";

const STORAGE_KEY = "sudoku_app_data";
const CURRENT_VERSION = 1;

function createDefaultData(): StoredData {
  return {
    currentGames: {},
    stats: createEmptyStats(),
    dailyHistory: {},
    settings: { ...DEFAULT_SETTINGS },
    version: CURRENT_VERSION,
  };
}

export function loadData(): StoredData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultData();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return createDefaultData();
    // Ensure all required fields exist
    return {
      currentGames: parsed.currentGames || {},
      stats: parsed.stats || createEmptyStats(),
      dailyHistory: parsed.dailyHistory || {},
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      version: parsed.version || CURRENT_VERSION,
    };
  } catch {
    return createDefaultData();
  }
}

export function saveData(data: StoredData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    console.warn("Failed to save to localStorage — storage may be full.");
  }
}

export function saveCurrentGame(mode: Mode, game: GameState | null): void {
  const data = loadData();
  if (game) {
    data.currentGames[mode] = game;
  } else {
    delete data.currentGames[mode];
  }
  saveData(data);
}

export function loadCurrentGame(mode: Mode): GameState | null {
  const data = loadData();
  return data.currentGames[mode] || null;
}

export function saveSettings(settings: UserSettings): void {
  const data = loadData();
  data.settings = settings;
  saveData(data);
}

export function loadSettings(): UserSettings {
  return loadData().settings;
}

export function updateStats(
  mode: Mode,
  difficulty: string,
  timeSeconds: number,
  mistakes: number,
  completed: boolean
): void {
  const data = loadData();
  const stats: ModeStats = data.stats[mode]?.[difficulty as keyof typeof data.stats[typeof mode]] || {
    gamesPlayed: 0,
    gamesCompleted: 0,
    bestTimeSeconds: null,
    totalTimeSeconds: 0,
    totalMistakes: 0,
  };
  stats.gamesPlayed++;
  if (completed) {
    stats.gamesCompleted++;
    stats.totalTimeSeconds += timeSeconds;
    stats.totalMistakes += mistakes;
    if (stats.bestTimeSeconds === null || timeSeconds < stats.bestTimeSeconds) {
      stats.bestTimeSeconds = timeSeconds;
    }
  }
  if (!data.stats[mode]) data.stats[mode] = {} as Record<string, ModeStats>;
  (data.stats[mode] as Record<string, ModeStats>)[difficulty] = stats;
  saveData(data);
}

export function addDailyCompletion(date: string, completion: DailyCompletion): void {
  const data = loadData();
  if (!data.dailyHistory[date]) {
    data.dailyHistory[date] = [];
  }
  // Don't add duplicate completions for same difficulty
  const existing = data.dailyHistory[date].find(
    (c) => c.difficulty === completion.difficulty
  );
  if (!existing) {
    data.dailyHistory[date].push(completion);
  }
  saveData(data);
}

export function getDailyHistory(): Record<string, DailyCompletion[]> {
  return loadData().dailyHistory;
}

export function getStreak(): { current: number; best: number } {
  const history = getDailyHistory();
  const dates = Object.keys(history).sort().reverse();

  if (dates.length === 0) return { current: 0, best: 0 };

  let current = 0;
  let best = 0;
  let streak = 0;
  let expectedDate = new Date();
  expectedDate.setHours(0, 0, 0, 0);

  for (const dateStr of dates) {
    const date = new Date(dateStr + "T00:00:00");
    const diffDays = Math.round(
      (expectedDate.getTime() - date.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays <= 1) {
      streak++;
      expectedDate = date;
      expectedDate.setDate(expectedDate.getDate() - 1);
    } else {
      if (current === 0) current = streak;
      best = Math.max(best, streak);
      streak = 1;
      expectedDate = date;
      expectedDate.setDate(expectedDate.getDate() - 1);
    }
  }

  if (current === 0) current = streak;
  best = Math.max(best, streak);

  return { current, best };
}

export function exportData(): string {
  return JSON.stringify(loadData(), null, 2);
}

export function importData(jsonStr: string): boolean {
  try {
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== "object" || !parsed.version) {
      return false;
    }
    saveData({
      currentGames: parsed.currentGames || {},
      stats: parsed.stats || createEmptyStats(),
      dailyHistory: parsed.dailyHistory || {},
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      version: CURRENT_VERSION,
    });
    return true;
  } catch {
    return false;
  }
}
