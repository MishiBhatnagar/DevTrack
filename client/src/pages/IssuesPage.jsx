import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertOctagon, CalendarClock, Pencil, Plus, Search, SearchX, Trash2, X, ListTodo } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import EmptyState from '../components/EmptyState';
import IssueFormModal from '../components/IssueFormModal';
import ConfirmDialog from '../components/ConfirmDialog';
import { Skeleton } from '../components/Spinner';
import { Avatar, IssueKey, PriorityIcon, TypeBadge } from '../components/Badges';
import { issueService } from '../services/issueService';
import { useToast } from '../context/ToastContext';
import { PRIORITIES, PRIORITY_META, SORT_OPTIONS, STATUSES, STATUS_META, TYPES } from '../utils/constants';
import { formatDate, getErrorMessage, isOverdue } from '../utils/format';

function useDebounced(value, delay = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

// Compact inline select styled as a badge, used for quick status/priority changes in the table.
function InlineSelect({ value, options, onChange, meta, label, disabled }) {
  return (
    <select
      aria-label={label}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      onClick={(e) => e.stopPropagation()}
      className={`cursor-pointer appearance-none rounded-md border-0 py-0.5 pl-2 pr-6 text-xs font-medium ring-1 ring-inset focus:ring-2 focus:ring-accent disabled:opacity-60 ${meta[value]?.badge}`}
      style={{ backgroundImage: 'none' }}
    >
      {options.map((o) => (
        <option key={o} value={o} className="bg-ink-850 text-ink-100">{o}</option>
      ))}
    </select>
  );
}

export default function IssuesPage() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchInput, setSearchInput] = useState(params.get('search') || '');
  const [modal, setModal] = useState({ open: false, issue: null });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const filters = useMemo(
    () => ({
      status: params.get('status') || '',
      priority: params.get('priority') || '',
      type: params.get('type') || '',
      sort: params.get('sort') || 'newest',
    }),
    [params]
  );
  const search = useDebounced(searchInput);

  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  };

  useEffect(() => {
    const next = new URLSearchParams(params);
    if (search) next.set('search', search);
    else next.delete('search');
    if (next.toString() !== params.toString()) setParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setIssues(await issueService.list({ ...filters, search }));
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load issues'));
    } finally {
      setLoading(false);
    }
  }, [filters, search]);

  useEffect(() => {
    load();
  }, [load]);

  const hasFilters = filters.status || filters.priority || filters.type || search;
  const clearFilters = () => {
    setSearchInput('');
    setParams(filters.sort !== 'newest' ? { sort: filters.sort } : {}, { replace: true });
  };

  const quickUpdate = async (issue, field, value) => {
    setBusyId(issue._id);
    try {
      const updated = field === 'status' ? await issueService.updateStatus(issue._id, value) : await issueService.update(issue._id, { [field]: value });
      setIssues((list) => list.map((i) => (i._id === updated._id ? updated : i)));
      toast.success(`${updated.key} ${field} → ${value}`);
      // Re-fetch so filters/sorting stay accurate after the change.
      if (filters[field] || filters.sort.startsWith('priority')) load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Update failed'));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await issueService.remove(toDelete._id);
      setIssues((list) => list.filter((i) => i._id !== toDelete._id));
      toast.success(`${toDelete.key} deleted`);
      setToDelete(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Delete failed'));
    } finally {
      setDeleting(false);
    }
  };

  const selectCls = 'input w-auto py-1.5 pr-8 text-sm';

  return (
    <>
      <PageHeader
        title="All Issues"
        description="Search, filter and manage every bug, feature and task."
        actions={
          <button className="btn-primary" onClick={() => setModal({ open: true, issue: null })}>
            <Plus className="h-4 w-4" /> New issue
          </button>
        }
      />

      {/* Toolbar */}
      <div className="card mb-4 flex flex-col gap-3 p-3 lg:flex-row lg:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" />
          <input
            type="search"
            className="input pl-9"
            placeholder="Search by title, ID, description or assignee…"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            aria-label="Search issues"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select className={selectCls} value={filters.status} onChange={(e) => setFilter('status', e.target.value)} aria-label="Filter by status">
            <option value="">All statuses</option>
            {STATUSES.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select className={selectCls} value={filters.priority} onChange={(e) => setFilter('priority', e.target.value)} aria-label="Filter by priority">
            <option value="">All priorities</option>
            {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
          </select>
          <select className={selectCls} value={filters.type} onChange={(e) => setFilter('type', e.target.value)} aria-label="Filter by type">
            <option value="">All types</option>
            {TYPES.map((t) => <option key={t}>{t}</option>)}
          </select>
          <select className={selectCls} value={filters.sort} onChange={(e) => setFilter('sort', e.target.value === 'newest' ? '' : e.target.value)} aria-label="Sort issues">
            {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          {hasFilters && (
            <button className="btn-ghost px-2.5 py-1.5" onClick={clearFilters}>
              <X className="h-4 w-4" /> Clear
            </button>
          )}
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading && issues.length === 0 ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}
          </div>
        ) : error ? (
          <EmptyState icon={AlertOctagon} title="Couldn't load issues" description={error} action={<button className="btn-secondary" onClick={load}>Try again</button>} />
        ) : issues.length === 0 ? (
          hasFilters ? (
            <EmptyState icon={SearchX} title="No matching issues" description="Try a different search term or clear the filters." action={<button className="btn-secondary" onClick={clearFilters}>Clear filters</button>} />
          ) : (
            <EmptyState
              icon={ListTodo}
              title="No issues yet"
              description="Create your first issue to start tracking work."
              action={<button className="btn-primary" onClick={() => setModal({ open: true, issue: null })}><Plus className="h-4 w-4" /> Create issue</button>}
            />
          )
        ) : (
          <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}>
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink-700/70 text-xs uppercase tracking-wide text-ink-500">
                  <th scope="col" className="px-4 py-3 font-medium">ID</th>
                  <th scope="col" className="px-4 py-3 font-medium">Title</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Priority</th>
                  <th scope="col" className="px-4 py-3 font-medium">Assignee</th>
                  <th scope="col" className="px-4 py-3 font-medium">Due</th>
                  <th scope="col" className="px-4 py-3 font-medium">Created</th>
                  <th scope="col" className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-800">
                {issues.map((issue) => {
                  const overdue = isOverdue(issue);
                  return (
                    <tr key={issue._id} className="group transition-colors hover:bg-ink-850/70">
                      <td className="whitespace-nowrap px-4 py-3"><IssueKey value={issue.key} /></td>
                      <td className="max-w-[360px] px-4 py-3">
                        <div className="flex items-center gap-2">
                          <TypeBadge type={issue.type} compact />
                          <Link to={`/issues/${issue._id}`} className="truncate font-medium text-ink-100 hover:text-accent-hover">
                            {issue.title}
                          </Link>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <InlineSelect label={`Status of ${issue.key}`} value={issue.status} options={STATUSES} meta={STATUS_META} disabled={busyId === issue._id} onChange={(v) => quickUpdate(issue, 'status', v)} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <PriorityIcon priority={issue.priority} />
                          <InlineSelect label={`Priority of ${issue.key}`} value={issue.priority} options={PRIORITIES} meta={PRIORITY_META} disabled={busyId === issue._id} onChange={(v) => quickUpdate(issue, 'priority', v)} />
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar name={issue.assignee} />
                          <span className={`truncate ${issue.assignee ? 'text-ink-200' : 'text-ink-500'}`}>{issue.assignee || 'Unassigned'}</span>
                        </div>
                      </td>
                      <td className={`whitespace-nowrap px-4 py-3 ${overdue ? 'text-rose-300' : 'text-ink-400'}`}>
                        <span className="inline-flex items-center gap-1.5">
                          {overdue && <CalendarClock className="h-3.5 w-3.5" aria-label="Overdue" />}
                          {formatDate(issue.dueDate, { month: 'short', day: 'numeric' })}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-ink-400">{formatDate(issue.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100">
                          <button className="icon-btn" onClick={() => setModal({ open: true, issue })} aria-label={`Edit ${issue.key}`}>
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button className="icon-btn hover:text-rose-300" onClick={() => setToDelete(issue)} aria-label={`Delete ${issue.key}`}>
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="border-t border-ink-800 px-4 py-2.5 text-xs text-ink-500">
              {issues.length} issue{issues.length === 1 ? '' : 's'}
            </div>
          </div>
        )}
      </div>

      <IssueFormModal open={modal.open} issue={modal.issue} onClose={() => setModal({ open: false, issue: null })} onSaved={load} />
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete issue?"
        message={toDelete ? `${toDelete.key} “${toDelete.title}” will be permanently deleted. This cannot be undone.` : ''}
        onCancel={() => setToDelete(null)}
        onConfirm={confirmDelete}
        loading={deleting}
      />
    </>
  );
}
