import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertOctagon, ChevronLeft, ChevronRight, Plus, Search } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import IssueFormModal from '../components/IssueFormModal';
import { Skeleton } from '../components/Spinner';
import { Avatar, IssueKey, PriorityBadge, TypeBadge } from '../components/Badges';
import { issueService } from '../services/issueService';
import { useToast } from '../context/ToastContext';
import { PRIORITIES, PRIORITY_META, STATUSES, STATUS_META } from '../utils/constants';
import { formatDate, getErrorMessage, isOverdue } from '../utils/format';

const rank = (p) => PRIORITIES.indexOf(p);

function KanbanCard({ issue, onMove, busy, onDragStart }) {
  const idx = STATUSES.indexOf(issue.status);
  const overdue = isOverdue(issue);
  return (
    <article
      draggable={!busy}
      onDragStart={(e) => onDragStart(e, issue)}
      className={`group rounded-lg border border-ink-700/70 bg-ink-850 p-3 shadow-card transition-colors hover:border-ink-600 ${busy ? 'opacity-50' : 'cursor-grab active:cursor-grabbing'}`}
      style={{ borderLeft: `2px solid ${PRIORITY_META[issue.priority].color}` }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <TypeBadge type={issue.type} compact />
          <IssueKey value={issue.key} />
        </div>
        <Avatar name={issue.assignee} />
      </div>
      <Link to={`/issues/${issue._id}`} className="mt-2 line-clamp-2 block text-sm font-medium leading-5 text-ink-100 hover:text-accent-hover">
        {issue.title}
      </Link>
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <PriorityBadge priority={issue.priority} />
          {issue.dueDate && (
            <span className={`truncate text-[11px] ${overdue ? 'text-rose-300' : 'text-ink-500'}`}>
              {formatDate(issue.dueDate, { month: 'short', day: 'numeric' })}
            </span>
          )}
        </div>
        <div className="flex shrink-0">
          <button
            className="icon-btn h-7 w-7"
            disabled={idx === 0 || busy}
            onClick={() => onMove(issue, STATUSES[idx - 1])}
            aria-label={idx > 0 ? `Move ${issue.key} to ${STATUSES[idx - 1]}` : `${issue.key} is in the first column`}
            title={idx > 0 ? `Move to ${STATUSES[idx - 1]}` : undefined}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            className="icon-btn h-7 w-7"
            disabled={idx === STATUSES.length - 1 || busy}
            onClick={() => onMove(issue, STATUSES[idx + 1])}
            aria-label={idx < STATUSES.length - 1 ? `Move ${issue.key} to ${STATUSES[idx + 1]}` : `${issue.key} is in the last column`}
            title={idx < STATUSES.length - 1 ? `Move to ${STATUSES[idx + 1]}` : undefined}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  );
}

export default function KanbanPage() {
  const toast = useToast();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [query, setQuery] = useState('');
  const [dragOver, setDragOver] = useState(null);
  const [createFor, setCreateFor] = useState(null);

  const load = useCallback(async () => {
    setError('');
    try {
      setIssues(await issueService.list({ sort: 'priority' }));
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load board'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const columns = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q ? issues.filter((i) => `${i.key} ${i.title} ${i.assignee}`.toLowerCase().includes(q)) : issues;
    return STATUSES.map((status) => ({
      status,
      items: filtered.filter((i) => i.status === status).sort((a, b) => rank(a.priority) - rank(b.priority)),
    }));
  }, [issues, query]);

  // Optimistic move with rollback on failure; the change is persisted via PATCH /status.
  const move = async (issue, status) => {
    if (!status || status === issue.status) return;
    const prev = issues;
    setBusyId(issue._id);
    setIssues((list) => list.map((i) => (i._id === issue._id ? { ...i, status } : i)));
    try {
      const updated = await issueService.updateStatus(issue._id, status);
      setIssues((list) => list.map((i) => (i._id === updated._id ? updated : i)));
      toast.success(`${issue.key} moved to ${status}`);
    } catch (err) {
      setIssues(prev);
      toast.error(getErrorMessage(err, 'Could not move issue'));
    } finally {
      setBusyId(null);
    }
  };

  const onDragStart = (e, issue) => {
    e.dataTransfer.setData('text/plain', issue._id);
    e.dataTransfer.effectAllowed = 'move';
  };
  const onDrop = (e, status) => {
    e.preventDefault();
    setDragOver(null);
    const issue = issues.find((i) => i._id === e.dataTransfer.getData('text/plain'));
    if (issue) move(issue, status);
  };

  return (
    <>
      <PageHeader
        title="Kanban Board"
        description="Move issues through the workflow with the arrow controls or by dragging cards."
        actions={
          <>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
              <input type="search" className="input w-56 py-1.5 pl-9" placeholder="Filter cards…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Filter cards" />
            </div>
            <button className="btn-primary" onClick={() => setCreateFor('Open')}>
              <Plus className="h-4 w-4" /> New issue
            </button>
          </>
        }
      />

      {error ? (
        <div className="card">
          <EmptyState icon={AlertOctagon} title="Couldn't load board" description={error} action={<button className="btn-secondary" onClick={load}>Try again</button>} />
        </div>
      ) : (
        <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0">
          <div className="grid min-w-[1000px] grid-cols-4 gap-4">
            {columns.map(({ status, items }) => (
              <section
                key={status}
                aria-label={`${status} column`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOver(status);
                }}
                onDragLeave={() => setDragOver((s) => (s === status ? null : s))}
                onDrop={(e) => onDrop(e, status)}
                className={`flex min-h-[60vh] flex-col rounded-xl border bg-ink-900/60 transition-colors ${dragOver === status ? 'border-accent/60 bg-accent-muted' : 'border-ink-800'}`}
              >
                <header className="flex items-center justify-between px-3 py-3">
                  <div className="flex items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${STATUS_META[status].dot}`} />
                    <h2 className="text-sm font-semibold text-ink-100">{status}</h2>
                    <span className="rounded-md bg-ink-800 px-1.5 py-0.5 text-xs tabular-nums text-ink-400">{loading ? '–' : items.length}</span>
                  </div>
                  <button className="icon-btn h-7 w-7" onClick={() => setCreateFor(status)} aria-label={`Create issue in ${status}`}>
                    <Plus className="h-4 w-4" />
                  </button>
                </header>
                <div className="flex flex-1 flex-col gap-2 px-2 pb-3">
                  {loading ? (
                    Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-lg" />)
                  ) : items.length === 0 ? (
                    <div className="flex flex-1 items-start justify-center rounded-lg border border-dashed border-ink-700/70 px-3 py-8 text-center text-xs text-ink-500">
                      {query ? 'No matching cards' : 'No issues here. Drop a card or create one.'}
                    </div>
                  ) : (
                    items.map((issue) => <KanbanCard key={issue._id} issue={issue} onMove={move} busy={busyId === issue._id} onDragStart={onDragStart} />)
                  )}
                </div>
              </section>
            ))}
          </div>
        </div>
      )}

      <IssueFormModal open={Boolean(createFor)} defaults={createFor ? { status: createFor } : undefined} onClose={() => setCreateFor(null)} onSaved={load} />
    </>
  );
}
