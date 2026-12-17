import { Bug, Sparkles, CheckSquare } from 'lucide-react';
import { PRIORITY_META, STATUS_META, TYPE_META } from '../utils/constants';
import { initials } from '../utils/format';

const base = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset';

export function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.Open;
  return (
    <span className={`${base} ${meta.badge}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
      {status}
    </span>
  );
}

export function PriorityIcon({ priority }) {
  const meta = PRIORITY_META[priority] || PRIORITY_META.Medium;
  return (
    <span className="inline-flex h-3 items-end gap-[2px]" aria-hidden="true">
      {[1, 2, 3, 4].map((i) => (
        <span key={i} className="w-[3px] rounded-sm" style={{ height: `${i * 25}%`, background: i <= meta.bars ? meta.color : '#2e313c' }} />
      ))}
    </span>
  );
}

export function PriorityBadge({ priority }) {
  const meta = PRIORITY_META[priority] || PRIORITY_META.Medium;
  return (
    <span className={`${base} ${meta.badge}`}>
      <PriorityIcon priority={priority} />
      {priority}
    </span>
  );
}

const TYPE_ICONS = { Bug, Feature: Sparkles, Task: CheckSquare };

export function TypeBadge({ type, compact = false }) {
  const Icon = TYPE_ICONS[type] || CheckSquare;
  const meta = TYPE_META[type] || TYPE_META.Task;
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${meta.text}`} title={type}>
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      {!compact && type}
      {compact && <span className="sr-only">{type}</span>}
    </span>
  );
}

const AVATAR_COLORS = ['bg-violet-500/20 text-violet-200', 'bg-sky-500/20 text-sky-200', 'bg-emerald-500/20 text-emerald-200', 'bg-amber-500/20 text-amber-200', 'bg-rose-500/20 text-rose-200', 'bg-indigo-500/20 text-indigo-200'];

export function Avatar({ name, size = 'sm' }) {
  const dims = size === 'sm' ? 'h-6 w-6 text-[10px]' : 'h-8 w-8 text-xs';
  if (!name) {
    return <span className={`inline-flex ${dims} items-center justify-center rounded-full border border-dashed border-ink-600 text-ink-500`} title="Unassigned">?</span>;
  }
  const hash = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return (
    <span className={`inline-flex ${dims} shrink-0 items-center justify-center rounded-full font-semibold ${AVATAR_COLORS[hash % AVATAR_COLORS.length]}`} title={name}>
      {initials(name)}
    </span>
  );
}

export function IssueKey({ value }) {
  return <span className="font-mono text-xs text-ink-400">{value}</span>;
}
