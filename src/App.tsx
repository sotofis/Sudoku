import { HashRouter, Routes, Route } from "react-router-dom";
import { GameProvider } from "./contexts/GameContext";
import { AppProvider } from "./contexts/AppContext";
import { Home } from "./pages/Home";
import { Game } from "./pages/Game";
import { Stats } from "./pages/Stats";
import { Settings } from "./pages/Settings";

export default function App() {
  return (
    <HashRouter>
      <AppProvider>
        <GameProvider>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/play/:mode" element={<Game />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </GameProvider>
      </AppProvider>
    </HashRouter>
  );
}
