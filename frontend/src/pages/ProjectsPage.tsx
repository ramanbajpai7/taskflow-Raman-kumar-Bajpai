import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/client';
import type { Project } from '../types';
import { Plus, FolderOpen, Calendar, Loader2, AlertCircle } from 'lucide-react';
import { format } from 'date-fns';

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();

  const fetchProjects = async () => {
    try {
      const { data } = await api.get('/projects');
      setProjects(data.projects || []);
    } catch {
      setError('Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchProjects(); }, []);

  const handleCreate = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      await api.post('/projects', { name: newName, description: newDesc || undefined });
      setShowCreate(false);
      setNewName('');
      setNewDesc('');
      fetchProjects();
    } catch {
      setError('Failed to create project');
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '40px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="skeleton" style={{ height: 160, borderRadius: 'var(--radius)' }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '40px 24px' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 4 }}>Projects</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 15 }}>
            {projects.length} project{projects.length !== 1 ? 's' : ''}
          </p>
        </div>
        <button
          id="create-project-btn"
          onClick={() => setShowCreate(true)}
          style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '12px 24px', borderRadius: 'var(--radius-sm)',
            border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600,
            background: 'linear-gradient(135deg, var(--accent), #a855f7)',
            color: '#fff', transition: 'transform 0.1s',
          }}
        >
          <Plus size={18} /> New Project
        </button>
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

      {/* Create modal */}
      {showCreate && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 100,
          background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
        }} onClick={() => setShowCreate(false)}>
          <div className="animate-slideUp" onClick={(e) => e.stopPropagation()} style={{
            width: '100%', maxWidth: 480, padding: 32,
            background: 'var(--bg-card)', borderRadius: 'var(--radius)',
            border: '1px solid var(--border-primary)',
          }}>
            <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 24 }}>Create Project</h2>

            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 6, color: 'var(--text-secondary)' }}>Name *</label>
              <input
                id="project-name-input"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="My awesome project"
                autoFocus
                style={{
                  width: '100%', padding: '12px 16px', borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-primary)', background: 'var(--bg-elevated)',
                  color: 'var(--text-primary)', fontSize: 15, outline: 'none',
                }}
              />
            </div>
            <div style={{ marginBottom: 28 }}>
              <label style={{ display: 'block', fontSize: 14, fontWeight: 500, marginBottom: 6, color: 'var(--text-secondary)' }}>Description</label>
              <textarea
                id="project-desc-input"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Optional description..."
                rows={3}
                style={{
                  width: '100%', padding: '12px 16px', borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-primary)', background: 'var(--bg-elevated)',
                  color: 'var(--text-primary)', fontSize: 15, outline: 'none', resize: 'vertical',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
              <button onClick={() => setShowCreate(false)} style={{
                padding: '10px 20px', borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-primary)', background: 'transparent',
                color: 'var(--text-secondary)', fontSize: 14, fontWeight: 500, cursor: 'pointer',
              }}>Cancel</button>
              <button
                id="project-create-submit"
                onClick={handleCreate}
                disabled={creating || !newName.trim()}
                style={{
                  padding: '10px 24px', borderRadius: 'var(--radius-sm)',
                  border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600,
                  background: 'var(--accent)', color: '#fff',
                  opacity: creating || !newName.trim() ? 0.6 : 1,
                  display: 'flex', alignItems: 'center', gap: 6,
                }}
              >
                {creating && <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} />}
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Projects grid */}
      {projects.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '80px 20px',
          background: 'var(--bg-card)', borderRadius: 'var(--radius)',
          border: '1px solid var(--border-primary)',
        }}>
          <FolderOpen size={48} style={{ color: 'var(--text-muted)', marginBottom: 16 }} />
          <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8 }}>No projects yet</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 24 }}>Create your first project to get started</p>
          <button onClick={() => setShowCreate(true)} style={{
            padding: '10px 24px', borderRadius: 'var(--radius-sm)',
            border: 'none', cursor: 'pointer', fontSize: 14, fontWeight: 600,
            background: 'var(--accent)', color: '#fff',
          }}>
            <Plus size={16} style={{ display: 'inline', verticalAlign: -3, marginRight: 6 }} />
            Create Project
          </button>
        </div>
      ) : (
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20,
        }}>
          {projects.map((p, i) => (
            <div
              key={p.id}
              className="animate-fadeIn"
              onClick={() => navigate(`/projects/${p.id}`)}
              style={{
                padding: 24, borderRadius: 'var(--radius)',
                background: 'var(--bg-card)', border: '1px solid var(--border-primary)',
                cursor: 'pointer', transition: 'all 0.2s',
                animationDelay: `${i * 0.05}s`, animationFillMode: 'both',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--accent)';
                (e.currentTarget as HTMLDivElement).style.transform = 'translateY(-2px)';
                (e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 24px rgba(108,92,231,0.15)';
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLDivElement).style.borderColor = 'var(--border-primary)';
                (e.currentTarget as HTMLDivElement).style.transform = 'translateY(0)';
                (e.currentTarget as HTMLDivElement).style.boxShadow = 'none';
              }}
            >
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{
                  width: 40, height: 40, borderRadius: 10,
                  background: `linear-gradient(135deg, ${['#6c5ce7', '#00d68f', '#ffa726', '#ff6b6b', '#45b7d1'][i % 5]}, ${['#a855f7', '#00b894', '#fdcb6e', '#ee5a24', '#0984e3'][i % 5]})`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                  <FolderOpen size={20} color="#fff" />
                </div>
              </div>
              <h3 style={{ fontSize: 17, fontWeight: 600, marginBottom: 6, lineHeight: 1.3 }}>{p.name}</h3>
              {p.description && (
                <p style={{
                  color: 'var(--text-muted)', fontSize: 14, lineHeight: 1.5,
                  overflow: 'hidden', textOverflow: 'ellipsis',
                  display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
                }}>
                  {p.description}
                </p>
              )}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 6, marginTop: 16,
                color: 'var(--text-muted)', fontSize: 13,
              }}>
                <Calendar size={14} />
                {format(new Date(p.created_at), 'MMM d, yyyy')}
              </div>
            </div>
          ))}
        </div>
      )}

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        input::placeholder, textarea::placeholder { color: var(--text-muted); }
        input:focus, textarea:focus { border-color: var(--accent) !important; box-shadow: 0 0 0 3px var(--accent-soft); }
      `}</style>
    </div>
  );
}
