import { formatTime } from "../../utils/formatting";

interface TimerProps {
  seconds: number;
  visible?: boolean;
}

export function Timer({ seconds, visible = true }: TimerProps) {
  if (!visible) return null;

  return (
    <span className="font-mono text-base font-medium text-ink-muted tabular-nums tracking-wider">
      {formatTime(seconds)}
    </span>
  );
}
