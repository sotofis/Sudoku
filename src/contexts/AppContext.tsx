import { createContext, useContext, useState, useCallback, type ReactNode } from "react";
import type { UserSettings, StoredData, Mode, Difficulty, DailyCompletion } from "../types";

import * as storage from "../utils/storage";

interface AppContextType {
  settings: UserSettings;
  updateSettings: (settings: Partial<UserSettings>) => void;
  data: StoredData;
  refreshData: () => void;
  recordGameComplete: (mode: Mode, difficulty: Difficulty, timeSeconds: number, mistakes: number) => void;
  recordDailyComplete: (date: string, completion: DailyCompletion) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<UserSettings>(() => storage.loadSettings());
  const [data, setData] = useState<StoredData>(() => storage.loadData());

  const refreshData = useCallback(() => {
    setData(storage.loadData());
    setSettings(storage.loadSettings());
  }, []);

  const updateSettings = useCallback((updates: Partial<UserSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...updates };
      storage.saveSettings(next);
      return next;
    });
  }, []);

  const recordGameComplete = useCallback(
    (mode: Mode, difficulty: Difficulty, timeSeconds: number, mistakes: number) => {
      storage.updateStats(mode, difficulty, timeSeconds, mistakes, true);
      storage.saveCurrentGame(mode, null);
      setData(storage.loadData());
    },
    []
  );

  const recordDailyComplete = useCallback(
    (date: string, completion: DailyCompletion) => {
      storage.addDailyCompletion(date, completion);
      storage.updateStats("daily", completion.difficulty, completion.timeSeconds, completion.mistakes, true);
      storage.saveCurrentGame("daily", null);
      setData(storage.loadData());
    },
    []
  );

  return (
    <AppContext.Provider
      value={{ settings, updateSettings, data, refreshData, recordGameComplete, recordDailyComplete }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useAppContext must be used within AppProvider");
  return context;
}
