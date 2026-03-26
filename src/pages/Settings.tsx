import { useNavigate } from "react-router-dom";
import { useAppContext } from "../contexts/AppContext";
import { exportData, importData } from "../utils/storage";
import { useCallback, useRef } from "react";

export function Settings() {
  const navigate = useNavigate();
  const { settings, updateSettings, refreshData } = useAppContext();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = useCallback(() => {
    const json = exportData();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const date = new Date().toISOString().split("T")[0];
    a.href = url;
    a.download = `sudoku-backup-${date}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleImport = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = (ev) => {
        const text = ev.target?.result as string;
        if (importData(text)) {
          refreshData();
          alert("Data imported successfully!");
        } else {
          alert("Invalid backup file.");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    },
    [refreshData]
  );

  return (
    <div className="flex-1 flex flex-col items-center px-6 py-10">
      <button
        onClick={() => navigate("/")}
        className="self-start text-ink-muted hover:text-ink text-sm font-medium transition-colors mb-8"
      >
        &larr; Back
      </button>

      <div className="text-center mb-10 animate-fade-up">
        <h2 className="font-display text-4xl font-bold text-ink mb-1">Settings</h2>
        <p className="font-display italic text-ink-muted">customize your experience</p>
      </div>

      <div className="w-full max-w-[420px] space-y-2 animate-fade-up stagger-1">
        <ToggleSetting
          label="Error highlighting"
          description="Flash conflicting numbers"
          value={settings.errorHighlighting}
          onChange={(v) => updateSettings({ errorHighlighting: v })}
        />
        <ToggleSetting
          label="Auto-remove notes"
          description="Clear pencil marks on placement"
          value={settings.autoRemoveNotes}
          onChange={(v) => updateSettings({ autoRemoveNotes: v })}
        />
        <ToggleSetting
          label="Timer visible"
          description="Show timer in Classic mode"
          value={settings.timerVisible}
          onChange={(v) => updateSettings({ timerVisible: v })}
        />
        <ToggleSetting
          label="Same number highlight"
          description="Glow matching numbers"
          value={settings.sameNumberHighlight}
          onChange={(v) => updateSettings({ sameNumberHighlight: v })}
        />
        <ToggleSetting
          label="Peer highlight"
          description="Highlight row, column & box"
          value={settings.peerHighlight}
          onChange={(v) => updateSettings({ peerHighlight: v })}
        />
      </div>

      <div className="w-full max-w-[420px] mt-12 animate-fade-up stagger-2">
        <h3 className="font-display text-xl font-semibold text-ink mb-4">Data</h3>
        <div className="flex gap-3">
          <button
            onClick={handleExport}
            className="flex-1 py-3 rounded-xl border border-ink/10 text-ink-muted font-medium text-sm hover:bg-ivory-dark transition-colors duration-200"
          >
            Export
          </button>
          <button
            onClick={handleImport}
            className="flex-1 py-3 rounded-xl border border-ink/10 text-ink-muted font-medium text-sm hover:bg-ivory-dark transition-colors duration-200"
          >
            Import
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>
        <p className="text-[11px] text-ink-muted/50 mt-2 text-center">
          Import replaces all current data
        </p>
      </div>

      <div className="w-full max-w-[420px] mt-12 animate-fade-up stagger-3">
        <h3 className="font-display text-xl font-semibold text-ink mb-4">Shortcuts</h3>
        <div className="bg-cream rounded-xl border border-ivory-dark p-5 text-sm space-y-3">
          <ShortcutRow keys="Arrows" action="Navigate" />
          <ShortcutRow keys="1–9" action="Place / toggle note" />
          <ShortcutRow keys="N" action="Notes mode" />
          <ShortcutRow keys="Cmd+Z" action="Undo" />
          <ShortcutRow keys="Cmd+Y" action="Redo" />
          <ShortcutRow keys="H" action="Hint" />
          <ShortcutRow keys="Del" action="Erase" />
          <ShortcutRow keys="Space" action="Pause" />
          <ShortcutRow keys="Esc" action="Deselect" />
        </div>
      </div>
    </div>
  );
}

function ToggleSetting({
  label,
  description,
  value,
  onChange,
}: {
  label: string;
  description: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between bg-cream rounded-xl p-4 border border-ivory-dark/80">
      <div>
        <div className="font-medium text-ink text-sm">{label}</div>
        <div className="text-[12px] text-ink-muted font-light">{description}</div>
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`relative w-11 h-6 rounded-full transition-colors duration-200 ${
          value ? "bg-teal" : "bg-ink-muted/25"
        }`}
        role="switch"
        aria-checked={value}
        aria-label={label}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 bg-cream rounded-full shadow-sm transition-transform duration-200 ${
            value ? "translate-x-5" : ""
          }`}
        />
      </button>
    </div>
  );
}

function ShortcutRow({ keys, action }: { keys: string; action: string }) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-ink-muted font-light">{action}</span>
      <kbd className="bg-ivory-dark/70 px-2.5 py-1 rounded-md text-[11px] font-mono font-medium text-ink-light border border-ink/5">
        {keys}
      </kbd>
    </div>
  );
}
