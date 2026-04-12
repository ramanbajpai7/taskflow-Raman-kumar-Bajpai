import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/client';
import { useAuth } from '../contexts/AuthContext';
import TaskModal from '../components/TaskModal';
import type { Project, Task, CreateTaskRequest, UpdateTaskRequest } from '../types';
import {
  ArrowLeft, Plus, AlertCircle, CheckCircle2,
  Clock, Circle, Flag, Calendar, Trash2, Edit3,
} from 'lucide-react';
import { format } from 'date-fns';

const STATUS_CONFIG: Record<string, { label: string; color: string; bg: string; icon: any }> = {
  todo: { label: 'To Do', color: 'var(--info)', bg: 'var(--info-soft)', icon: Circle },
  in_progress: { label: 'In Progress', color: 'var(--warning)', bg: 'var(--warning-soft)', icon: Clock },
  done: { label: 'Done', color: 'var(--success)', bg: 'var(--success-soft)', icon: CheckCircle2 },
};

const PRIORITY_CONFIG: Record<string, { label: string; color: string }> = {
  high: { label: 'High', color: 'var(--danger)' },
  medium: { label: 'Medium', color: 'var(--warning)' },
  low: { label: 'Low', color: 'var(--text-muted)' },
};

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const [projRes, taskRes] = await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/projects/${id}/tasks${statusFilter ? `?status=${statusFilter}` : ''}`),
      ]);
      setProject(projRes.data);
      setTasks(taskRes.data.tasks || []);
    } catch {
      setError('Failed to load project');
    } finally {
      setLoading(false);
    }
  }, [id, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleCreateTask = async (data: CreateTaskRequest | UpdateTaskRequest) => {
    await api.post(`/projects/${id}/tasks`, data);
    fetchData();
  };

  const handleUpdateTask = async (data: CreateTaskRequest | UpdateTaskRequest) => {
    if (!editingTask) return;
    await api.patch(`/tasks/${editingTask.id}`, data);
    fetchData();
  };

  const handleStatusChange = async (task: Task, newStatus: string) => {
    // Optimistic update
    const previous = [...tasks];
    setTasks((prev) => prev.map((t) => t.id === task.id ? { ...t, status: newStatus as Task['status'] } : t));
    try {
      await api.patch(`/tasks/${task.id}`, { status: newStatus });
    } catch {
      setTasks(previous); // Revert on error
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!confirm('Delete this task?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    } catch {
      setError('Failed to delete task');
    }
  };

  const handleDeleteProject = async () => {
    if (!confirm('Delete this project and all its tasks?')) return;
    try {
      await api.delete(`/projects/${id}`);
      navigate('/projects');
    } catch {
      setError('Failed to delete project');
    }
  };

  if (loading) {
    return (
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '40px 24px' }}>
        <div className="skeleton" style={{ height: 32, width: 200, marginBottom: 24 }} />
        <div className="skeleton" style={{ height: 16, width: 300, marginBottom: 40 }} />
        {[1, 2, 3].map((i) => (
          <div key={i} className="skeleton" style={{ height: 80, marginBottom: 12, borderRadius: 'var(--radius-sm)' }} />
        ))}
      </div>
    );
  }

  if (!project) {
    return (
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '40px 24px', textAlign: 'center' }}>
        <AlertCircle size={48} style={{ color: 'var(--text-muted)', marginBottom: 16 }} />
        <h2 style={{ fontSize: 20, marginBottom: 8 }}>Project not found</h2>
        <button onClick={() => navigate('/projects')} style={{
          padding: '10px 20px', borderRadius: 'var(--radius-sm)',
          border: 'none', background: 'var(--accent)', color: '#fff',
          cursor: 'pointer', fontSize: 14, fontWeight: 500,
        }}>Back to Projects</button>
      </div>
    );
  }

  const isOwner = project.owner_id === user?.id;

  // Group by status
  const grouped = {
    todo: tasks.filter((t) => t.status === 'todo'),
    in_progress: tasks.filter((t) => t.status === 'in_progress'),
    done: tasks.filter((t) => t.status === 'done'),
  };

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '40px 24px' }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <button onClick={() => navigate('/projects')} style={{
          display: 'flex', alignItems: 'center', gap: 6,
          background: 'none', border: 'none', cursor: 'pointer',
          color: 'var(--text-muted)', fontSize: 14, marginBottom: 16,
        }}>
          <ArrowLeft size={16} /> Back to Projects
        </button>

        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 6 }}>{project.name}</h1>
            {project.description && <p style={{ color: 'var(--text-muted)', fontSize: 15 }}>{project.description}</p>}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              id="add-task-btn"
              onClick={() => { setEditingTask(null); setShowTaskModal(true); }}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '10px 20px', borderRadius: 'var(--radius-sm)',
                border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600,
                background: 'linear-gradient(135deg, var(--accent), #a855f7)', color: '#fff',
              }}
            >
              <Plus size={16} /> Add Task
            </button>
            {isOwner && (
              <button onClick={handleDeleteProject} style={{
                padding: '10px 14px', borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-primary)', background: 'transparent',
                color: 'var(--danger)', cursor: 'pointer',
              }}>
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '12px 16px', borderRadius: 'var(--radius-sm)',
          background: 'var(--danger-soft)', color: 'var(--danger)',
          fontSize: 14, marginBottom: 20,
        }}>
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {/* Filter tabs */}
      <div style={{
        display: 'flex', gap: 8, marginBottom: 28, flexWrap: 'wrap',
      }}>
        {[{ value: '', label: 'All' }, { value: 'todo', label: 'To Do' }, { value: 'in_progress', label: 'In Progress' }, { value: 'done', label: 'Done' }].map((f) => (
          <button
            key={f.value}
            onClick={() => setStatusFilter(f.value)}
            style={{
              padding: '8px 16px', borderRadius: 20,
              border: '1px solid ' + (statusFilter === f.value ? 'var(--accent)' : 'var(--border-primary)'),
              background: statusFilter === f.value ? 'var(--accent-soft)' : 'transparent',
              color: statusFilter === f.value ? 'var(--accent)' : 'var(--text-secondary)',
              fontSize: 13, fontWeight: 500, cursor: 'pointer', transition: 'all 0.2s',
            }}
          >
            {f.label}
            {f.value === '' && ` (${tasks.length})`}
            {f.value === 'todo' && ` (${grouped.todo.length})`}
            {f.value === 'in_progress' && ` (${grouped.in_progress.length})`}
            {f.value === 'done' && ` (${grouped.done.length})`}
          </button>
        ))}
      </div>

      {/* Tasks */}
      {tasks.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '60px 20px',
          background: 'var(--bg-card)', borderRadius: 'var(--radius)',
          border: '1px solid var(--border-primary)',
        }}>
          <CheckCircle2 size={40} style={{ color: 'var(--text-muted)', marginBottom: 12 }} />
          <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>
            {statusFilter ? 'No tasks with this status' : 'No tasks yet'}
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
            {statusFilter ? 'Try a different filter' : 'Create your first task to get started'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {tasks.map((task, i) => {
            const sc = STATUS_CONFIG[task.status];
            const pc = PRIORITY_CONFIG[task.priority];
            const StatusIcon = sc.icon;
            return (
              <div
                key={task.id}
                className="animate-fadeIn"
                style={{
                  padding: '18px 20px', borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-card)', border: '1px solid var(--border-primary)',
                  transition: 'border-color 0.2s',
                  animationDelay: `${i * 0.03}s`, animationFillMode: 'both',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--border-subtle)')}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border-primary)')}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
                  {/* Status button */}
                  <button
                    onClick={() => {
                      const next = task.status === 'todo' ? 'in_progress' : task.status === 'in_progress' ? 'done' : 'todo';
                      handleStatusChange(task, next);
                    }}
                    title="Click to advance status"
                    style={{
                      background: sc.bg, border: 'none', cursor: 'pointer',
                      width: 32, height: 32, borderRadius: 8, flexShrink: 0,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      marginTop: 2, transition: 'transform 0.1s',
                    }}
                  >
                    <StatusIcon size={16} style={{ color: sc.color }} />
                  </button>

                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                      <span style={{
                        fontSize: 15, fontWeight: 500,
                        textDecoration: task.status === 'done' ? 'line-through' : 'none',
                        color: task.status === 'done' ? 'var(--text-muted)' : 'var(--text-primary)',
                      }}>
                        {task.title}
                      </span>
                      <span style={{
                        padding: '2px 8px', borderRadius: 12, fontSize: 11, fontWeight: 600,
                        background: sc.bg, color: sc.color,
                      }}>{sc.label}</span>
                    </div>

                    {task.description && (
                      <p style={{ color: 'var(--text-muted)', fontSize: 13, lineHeight: 1.5, marginBottom: 8 }}>
                        {task.description}
                      </p>
                    )}

                    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
                      <span style={{
                        display: 'flex', alignItems: 'center', gap: 4,
                        fontSize: 12, color: pc.color,
                      }}>
                        <Flag size={12} /> {pc.label}
                      </span>
                      {task.due_date && (
                        <span style={{
                          display: 'flex', alignItems: 'center', gap: 4,
                          fontSize: 12, color: 'var(--text-muted)',
                        }}>
                          <Calendar size={12} /> {format(new Date(task.due_date), 'MMM d, yyyy')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      onClick={() => { setEditingTask(task); setShowTaskModal(true); }}
                      style={{
                        width: 32, height: 32, borderRadius: 6,
                        border: 'none', background: 'transparent',
                        color: 'var(--text-muted)', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      onClick={() => handleDeleteTask(task.id)}
                      style={{
                        width: 32, height: 32, borderRadius: 6,
                        border: 'none', background: 'transparent',
                        color: 'var(--text-muted)', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Task Modal */}
      {showTaskModal && (
        <TaskModal
          task={editingTask}
          projectId={id!}
          onClose={() => { setShowTaskModal(false); setEditingTask(null); }}
          onSave={editingTask ? handleUpdateTask : handleCreateTask}
        />
      )}
    </div>
  );
}
