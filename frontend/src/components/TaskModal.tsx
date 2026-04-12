import { useState } from 'react';
import { Loader2, X } from 'lucide-react';
import type { Task, CreateTaskRequest, UpdateTaskRequest } from '../types';

interface Props {
  task?: Task | null;
  projectId: string;
  onClose: () => void;
  onSave: (data: CreateTaskRequest | UpdateTaskRequest) => Promise<void>;
}

export default function TaskModal({ task, projectId: _projectId, onClose, onSave }: Props) {
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [status, setStatus] = useState(task?.status || 'todo');
  const [priority, setPriority] = useState(task?.priority || 'medium');
  const [dueDate, setDueDate] = useState(task?.due_date || '');
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isEdit = !!task;

  const handleSubmit = async () => {
    const errs: Record<string, string> = {};
    if (!title.trim()) errs.title = 'Title is required';
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setSaving(true);
    try {
      if (isEdit) {
        await onSave({
          title: title.trim(),
          description: description || undefined,
          status: status as Task['status'],
          priority: priority as Task['priority'],
          due_date: dueDate || null,
        } as UpdateTaskRequest);
      } else {
        await onSave({
          title: title.trim(),
          description: description || undefined,
          priority: priority as Task['priority'],
          due_date: dueDate || undefined,
        } as CreateTaskRequest);
      }
      onClose();
    } catch {
      setErrors({ submit: 'Failed to save task' });
    } finally {
      setSaving(false);
    }
  };

  const selectStyle = {
    width: '100%', padding: '10px 14px', borderRadius: 'var(--radius-sm)',
    border: '1px solid var(--border-primary)', background: 'var(--bg-elevated)',
    color: 'var(--text-primary)', fontSize: 14, outline: 'none', cursor: 'pointer',
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 100,
      background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
    }} onClick={onClose}>
      <div className="animate-slideUp" onClick={(e) => e.stopPropagation()} style={{
        width: '100%', maxWidth: 520, padding: 32,
        background: 'var(--bg-card)', borderRadius: 'var(--radius)',
        border: '1px solid var(--border-primary)',
        maxHeight: '90vh', overflowY: 'auto',
      }}>
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
          <h2 style={{ fontSize: 20, fontWeight: 600 }}>{isEdit ? 'Edit Task' : 'New Task'}</h2>
          <button onClick={onClose} style={{
            background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)',
            width: 32, height: 32, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <X size={20} />
          </button>
        </div>

        {errors.submit && (
          <div style={{
            padding: '10px 14px', borderRadius: 'var(--radius-sm)',
            background: 'var(--danger-soft)', color: 'var(--danger)',
            fontSize: 13, marginBottom: 16,
          }}>{errors.submit}</div>
        )}

        {/* Title */}
        <div style={{ marginBottom: 18 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 500, marginBottom: 6, color: 'var(--text-secondary)' }}>Title *</label>
          <input
            id="task-title-input"
            value={title}
            onChange={(e) => { setTitle(e.target.value); setErrors({}); }}
            placeholder="Task title..."
            autoFocus
            style={{
              width: '100%', padding: '10px 14px', borderRadius: 'var(--radius-sm)',
              border: `1px solid ${errors.title ? 'var(--danger)' : 'var(--border-primary)'}`,
              background: 'var(--bg-elevated)', color: 'var(--text-primary)',
              fontSize: 14, outline: 'none',
            }}
          />
          {errors.title && <p style={{ color: 'var(--danger)', fontSize: 12, marginTop: 4 }}>{errors.title}</p>}
        </div>

        {/* Description */}
        <div style={{ marginBottom: 18 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 500, marginBottom: 6, color: 'var(--text-secondary)' }}>Description</label>
          <textarea
            id="task-desc-input"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description..."
            rows={3}
            style={{
              width: '100%', padding: '10px 14px', borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-primary)', background: 'var(--bg-elevated)',
              color: 'var(--text-primary)', fontSize: 14, outline: 'none', resize: 'vertical',
            }}
          />
        </div>

        {/* Status & Priority side by side */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 18 }}>
          {isEdit && (
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, marginBottom: 6, color: 'var(--text-secondary)' }}>Status</label>
              <select id="task-status-select" value={status} onChange={(e) => setStatus(e.target.value as Task['status'])} style={selectStyle}>
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Done</option>
              </select>
            </div>
          )}
          <div>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, marginBottom: 6, color: 'var(--text-secondary)' }}>Priority</label>
            <select id="task-priority-select" value={priority} onChange={(e) => setPriority(e.target.value as Task['priority'])} style={selectStyle}>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
        </div>

        {/* Due date */}
        <div style={{ marginBottom: 28 }}>
          <label style={{ display: 'block', fontSize: 13, fontWeight: 500, marginBottom: 6, color: 'var(--text-secondary)' }}>Due Date</label>
          <input
            id="task-duedate-input"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            style={{
              ...selectStyle,
              colorScheme: 'dark',
            }}
          />
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{
            padding: '10px 20px', borderRadius: 'var(--radius-sm)',
            border: '1px solid var(--border-primary)', background: 'transparent',
            color: 'var(--text-secondary)', fontSize: 14, fontWeight: 500, cursor: 'pointer',
          }}>Cancel</button>
          <button
            id="task-save-btn"
            onClick={handleSubmit}
            disabled={saving}
            style={{
              padding: '10px 24px', borderRadius: 'var(--radius-sm)',
              border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600,
              background: 'var(--accent)', color: '#fff',
              opacity: saving ? 0.6 : 1,
              display: 'flex', alignItems: 'center', gap: 6,
            }}
          >
            {saving && <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />}
            {isEdit ? 'Update' : 'Create'}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        input::placeholder, textarea::placeholder { color: var(--text-muted); }
        input:focus, textarea:focus, select:focus { border-color: var(--accent) !important; box-shadow: 0 0 0 3px var(--accent-soft); }
      `}</style>
    </div>
  );
}
