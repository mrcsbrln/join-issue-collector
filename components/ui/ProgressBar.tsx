interface ProgressBarProps {
  completed: number;
  total: number;
  className?: string;
}

export default function ProgressBar({
  completed,
  total,
  className = "",
}: ProgressBarProps) {
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);

  return (
    <div className={["flex items-center gap-3", className].join(" ")}>
      <div className="flex-1 h-2 bg-border/50 rounded-full overflow-hidden">
        <div
          className="h-full bg-blue rounded-full transition-all duration-300"
          style={{ width: `${pct}%` }}
          role="progressbar"
          aria-valuenow={completed}
          aria-valuemin={0}
          aria-valuemax={total}
        />
      </div>
      <span className="text-sm text-ink-soft tabular-nums whitespace-nowrap">
        {completed}/{total} Subtasks
      </span>
    </div>
  );
}
