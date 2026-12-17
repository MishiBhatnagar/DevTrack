import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertOctagon, ArrowLeft, Pencil, Trash2 } from 'lucide-react';
import IssueFormModal from '../components/IssueFormModal';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { PageLoader } from '../components/Spinner';
import { Avatar, IssueKey, PriorityBadge, StatusBadge, TypeBadge } from '../components/Badges';
import { issueService } from '../services/issueService';
import { useToast } from '../context/ToastContext';
import { PRIORITIES, STATUSES } from '../utils/constants';
import { formatDate, formatDateTime, getErrorMessage, isOverdue } from '../utils/format';

function Field({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <dt className="text-xs text-ink-500">{label}</dt>
      <dd className="text-right text-sm text-ink-200">{children}</dd>
    </div>
  );
}

export default function IssueDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [issue, setIssue] = useState(null);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      setIssue(await issueService.get(id));
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load issue'));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const quickUpdate = async (field, value) => {
    setSaving(true);
    try {
      const updated = field === 'status' ? await issueService.updateStatus(id, value) : await issueService.update(id, { [field]: value });
      setIssue(updated);
      toast.success(`${field[0].toUpperCase()}${field.slice(1)} set to ${value}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Update failed'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await issueService.remove(id);
      toast.success(`${issue.key} deleted`);
      navigate('/issues', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Delete failed'));
      setDeleting(false);
    }
  };

  if (error) {
    return (
      <div className="card">
        <EmptyState icon={AlertOctagon} title="Issue unavailable" description={error} action={<Link to="/issues" className="btn-secondary">Back to issues</Link>} />
      </div>
    );
  }
  if (!issue) return <PageLoader label="Loading issue…" />;

  return (
    <>
      <Link to="/issues" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink-400 hover:text-ink-100">
        <ArrowLeft className="h-4 w-4" /> All issues
      </Link>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center gap-3">
            <IssueKey value={issue.key} />
            <TypeBadge type={issue.type} />
            <StatusBadge status={issue.status} />
            <PriorityBadge priority={issue.priority} />
          </div>
          <h1 className="mt-3 text-xl font-semibold leading-snug text-ink-100">{issue.title}</h1>
          <div className="mt-5 border-t border-ink-800 pt-5">
            <h2 className="mb-2 text-xs font-medium uppercase tracking-wide text-ink-500">Description</h2>
            {issue.description ? (
              <p className="whitespace-pre-wrap text-sm leading-6 text-ink-300">{issue.description}</p>
            ) : (
              <p className="text-sm italic text-ink-500">No description provided.</p>
            )}
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            <button className="btn-secondary" onClick={() => setEditOpen(true)}>
              <Pencil className="h-4 w-4" /> Edit
            </button>
            <button className="btn-secondary hover:border-rose-500/50 hover:text-rose-300" onClick={() => setConfirmOpen(true)}>
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          </div>
        </div>

        <aside className="card h-fit p-5">
          <div className="space-y-3">
            <div>
              <label htmlFor="detail-status" className="label">Status</label>
              <select id="detail-status" className="input" value={issue.status} disabled={saving} onChange={(e) => quickUpdate('status', e.target.value)}>
                {STATUSES.map((s) => <option key={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="detail-priority" className="label">Priority</label>
              <select id="detail-priority" className="input" value={issue.priority} disabled={saving} onChange={(e) => quickUpdate('priority', e.target.value)}>
                {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <dl className="mt-4 divide-y divide-ink-800 border-t border-ink-800">
            <Field label="Assignee">
              <span className="inline-flex items-center gap-2">
                <Avatar name={issue.assignee} /> {issue.assignee || <span className="text-ink-500">Unassigned</span>}
              </span>
            </Field>
            <Field label="Due date">
              <span className={isOverdue(issue) ? 'text-rose-300' : ''}>
                {formatDate(issue.dueDate)}
                {isOverdue(issue) && ' · overdue'}
              </span>
            </Field>
            <Field label="Created">{formatDateTime(issue.createdAt)}</Field>
            <Field label="Updated">{formatDateTime(issue.updatedAt)}</Field>
          </dl>
        </aside>
      </div>

      <IssueFormModal open={editOpen} issue={issue} onClose={() => setEditOpen(false)} onSaved={setIssue} />
      <ConfirmDialog
        open={confirmOpen}
        title="Delete issue?"
        message={`${issue.key} “${issue.title}” will be permanently deleted. This cannot be undone.`}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
        loading={deleting}
      />
    </>
  );
}
