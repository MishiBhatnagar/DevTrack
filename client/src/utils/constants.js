export const STATUSES = ['Open', 'In Progress', 'Resolved', 'Closed'];
export const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];
export const TYPES = ['Bug', 'Feature', 'Task'];

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'priority', label: 'Priority: high → low' },
  { value: 'priority_asc', label: 'Priority: low → high' },
  { value: 'updated', label: 'Recently updated' },
];

// Badge styles + chart colors kept together so the whole UI stays consistent.
export const STATUS_META = {
  Open: { badge: 'bg-sky-500/10 text-sky-300 ring-sky-500/25', dot: 'bg-sky-400', color: '#38bdf8' },
  'In Progress': { badge: 'bg-amber-500/10 text-amber-300 ring-amber-500/25', dot: 'bg-amber-400', color: '#fbbf24' },
  Resolved: { badge: 'bg-emerald-500/10 text-emerald-300 ring-emerald-500/25', dot: 'bg-emerald-400', color: '#34d399' },
  Closed: { badge: 'bg-ink-500/20 text-ink-300 ring-ink-500/40', dot: 'bg-ink-400', color: '#7c8191' },
};

export const PRIORITY_META = {
  Critical: { badge: 'bg-rose-500/10 text-rose-300 ring-rose-500/30', color: '#f43f5e', bars: 4 },
  High: { badge: 'bg-orange-500/10 text-orange-300 ring-orange-500/25', color: '#fb923c', bars: 3 },
  Medium: { badge: 'bg-violet-500/10 text-violet-300 ring-violet-500/25', color: '#a78bfa', bars: 2 },
  Low: { badge: 'bg-slate-500/10 text-slate-300 ring-slate-500/25', color: '#64748b', bars: 1 },
};

export const TYPE_META = {
  Bug: { text: 'text-rose-300', color: '#fb7185' },
  Feature: { text: 'text-violet-300', color: '#a78bfa' },
  Task: { text: 'text-sky-300', color: '#7dd3fc' },
};
