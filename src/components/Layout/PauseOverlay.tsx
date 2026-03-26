interface PauseOverlayProps {
  onResume: () => void;
  onQuit: () => void;
}

export function PauseOverlay({ onResume, onQuit }: PauseOverlayProps) {
  return (
    <div className="fixed inset-0 bg-ink/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-cream rounded-2xl shadow-[0_8px_40px_rgba(26,26,46,0.15)] p-8 max-w-sm w-full text-center border border-ivory-dark animate-modal">
        <h2 className="font-display text-3xl font-bold text-ink mb-2">Paused</h2>
        <p className="text-ink-muted font-light mb-8">Take your time</p>
        <div className="flex gap-3">
          <button
            onClick={onQuit}
            className="flex-1 py-3 px-4 rounded-xl border border-ink/10 text-ink-muted font-medium text-sm hover:bg-ivory-dark transition-colors duration-200"
          >
            Quit
          </button>
          <button
            onClick={onResume}
            className="flex-1 py-3 px-4 rounded-xl bg-ink text-cream font-medium text-sm hover:bg-ink-light transition-colors duration-200"
          >
            Resume
          </button>
        </div>
      </div>
    </div>
  );
}
