export default function StatCard({ label, value, icon: Icon, tone = 'text-ink-300', hint }) {
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-ink-400">{label}</span>
        {Icon && <Icon className={`h-4 w-4 ${tone}`} aria-hidden="true" />}
      </div>
      <div className="mt-3 text-2xl font-semibold tabular-nums text-ink-100">{value}</div>
      {hint && <div className="mt-1 text-xs text-ink-500">{hint}</div>}
    </div>
  );
}
