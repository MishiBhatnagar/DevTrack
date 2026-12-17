import { useEffect, useState } from 'react';
import Modal from './Modal';
import Spinner from './Spinner';
import { PRIORITIES, STATUSES, TYPES } from '../utils/constants';
import { getErrorMessage, toDateInput } from '../utils/format';
import { issueService } from '../services/issueService';
import { useToast } from '../context/ToastContext';

const EMPTY = { title: '', description: '', type: 'Bug', priority: 'Medium', status: 'Open', assignee: '', dueDate: '' };

function validate(form) {
  const errors = {};
  const title = form.title.trim();
  if (!title) errors.title = 'Title is required';
  else if (title.length < 3) errors.title = 'Title must be at least 3 characters';
  else if (title.length > 150) errors.title = 'Title must be 150 characters or fewer';
  if (form.description.length > 5000) errors.description = 'Description must be 5000 characters or fewer';
  if (form.assignee.length > 80) errors.assignee = 'Assignee must be 80 characters or fewer';
  return errors;
}

/**
 * Create / edit modal. Pass `issue` to edit; omit to create.
 * `defaults` pre-fills fields when creating (e.g. status from a Kanban column).
 */
export default function IssueFormModal({ open, onClose, issue, defaults, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(issue);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      issue
        ? {
            title: issue.title,
            description: issue.description || '',
            type: issue.type,
            priority: issue.priority,
            status: issue.status,
            assignee: issue.assignee || '',
            dueDate: toDateInput(issue.dueDate),
          }
        : { ...EMPTY, ...defaults }
    );
  }, [open, issue, defaults]);

  const set = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const v = validate(form);
    setErrors(v);
    if (Object.keys(v).length) return;

    setSaving(true);
    const payload = { ...form, title: form.title.trim(), assignee: form.assignee.trim(), dueDate: form.dueDate || null };
    try {
      const saved = isEdit ? await issueService.update(issue._id, payload) : await issueService.create(payload);
      toast.success(isEdit ? `${saved.key} updated` : `${saved.key} created`);
      onSaved?.(saved);
      onClose();
    } catch (err) {
      const fieldErrors = err.response?.data?.errors;
      if (Array.isArray(fieldErrors)) setErrors(Object.fromEntries(fieldErrors.map((x) => [x.field, x.message])));
      toast.error(getErrorMessage(err, 'Could not save issue'));
    } finally {
      setSaving(false);
    }
  };

  const fieldErr = (name) =>
    errors[name] && (
      <p id={`${name}-error`} className="mt-1 text-xs text-rose-400">
        {errors[name]}
      </p>
    );

  return (
    <Modal
      open={open}
      onClose={saving ? undefined : onClose}
      title={isEdit ? `Edit ${issue.key}` : 'Create issue'}
      description={isEdit ? 'Update the details of this issue.' : 'Track a new bug, feature or task.'}
      size="lg"
      footer={
        <>
          <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="issue-form" className="btn-primary" disabled={saving}>
            {saving && <Spinner className="h-4 w-4" />}
            {isEdit ? 'Save changes' : 'Create issue'}
          </button>
        </>
      }
    >
      <form id="issue-form" onSubmit={submit} noValidate className="space-y-4">
        <div>
          <label htmlFor="title" className="label">
            Title <span className="text-rose-400">*</span>
          </label>
          <input
            id="title"
            className={`input ${errors.title ? 'input-error' : ''}`}
            value={form.title}
            onChange={set('title')}
            placeholder="e.g. Login API returns 500 on expired token"
            maxLength={150}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'title-error' : undefined}
          />
          {fieldErr('title')}
        </div>

        <div>
          <label htmlFor="description" className="label">Description</label>
          <textarea
            id="description"
            rows={5}
            className={`input resize-y ${errors.description ? 'input-error' : ''}`}
            value={form.description}
            onChange={set('description')}
            placeholder="Steps to reproduce, expected vs actual behaviour, logs…"
          />
          {fieldErr('description')}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="type" className="label">Type</label>
            <select id="type" className="input" value={form.type} onChange={set('type')}>
              {TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="priority" className="label">Priority</label>
            <select id="priority" className="input" value={form.priority} onChange={set('priority')}>
              {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="status" className="label">Status</label>
            <select id="status" className="input" value={form.status} onChange={set('status')}>
              {STATUSES.map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="assignee" className="label">Assignee</label>
            <input
              id="assignee"
              className={`input ${errors.assignee ? 'input-error' : ''}`}
              value={form.assignee}
              onChange={set('assignee')}
              placeholder="Unassigned"
              maxLength={80}
            />
            {fieldErr('assignee')}
          </div>
          <div>
            <label htmlFor="dueDate" className="label">Due date</label>
            <input id="dueDate" type="date" className="input [color-scheme:dark]" value={form.dueDate} onChange={set('dueDate')} />
          </div>
        </div>
      </form>
    </Modal>
  );
}
