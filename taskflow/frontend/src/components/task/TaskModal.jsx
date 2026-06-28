import { useState, useEffect } from 'react';
import { api } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { X, Trash2, Send, AlertCircle, Calendar, User, Tag } from 'lucide-react';
import { format } from 'date-fns';

const PRIORITIES = ['low', 'medium', 'high'];

export default function TaskModal({ task, columns, members, onClose, onUpdate, onDelete }) {
  const { user } = useAuth();
  const [editing, setEditing] = useState({ title: task.title, description: task.description || '', priority: task.priority, due_date: task.due_date || '', assignee_id: task.assignee_id || '', column_id: task.column_id });
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api.getComments(task.id).then(setComments).catch(() => {});
  }, [task.id]);

  const save = async () => {
    setSaving(true);
    try {
      const updated = await api.updateTask(task.id, editing);
      onUpdate(updated);
    } finally {
      setSaving(false);
    }
  };

  const sendComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setSending(true);
    try {
      const c = await api.addComment(task.id, { content: newComment });
      setComments(cs => [...cs, c]);
      setNewComment('');
    } finally {
      setSending(false);
    }
  };

  const removeComment = async (id) => {
    await api.deleteComment(task.id, id);
    setComments(cs => cs.filter(c => c.id !== id));
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.7)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', zIndex: 300, padding: '48px 16px', overflowY: 'auto' }}>
      <div className="card scrollbar" style={{ width: '100%', maxWidth: 680, position: 'relative' }}>
        {/* Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1 }}>
            <input value={editing.title} onChange={e => setEditing(f => ({ ...f, title: e.target.value }))}
              style={{ fontSize: 18, fontWeight: 700, background: 'transparent', border: 'none', padding: 0, width: '100%', color: 'var(--text)' }} />
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={16} /></button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 220px', gap: 0 }}>
          {/* Main */}
          <div style={{ padding: 24, borderRight: '1px solid var(--border)' }}>
            <div style={{ marginBottom: 20 }}>
              <label className="label">Description</label>
              <textarea value={editing.description} onChange={e => setEditing(f => ({ ...f, description: e.target.value }))} placeholder="Add a description…" style={{ minHeight: 100 }} />
            </div>

            {/* Comments */}
            <div>
              <label className="label" style={{ marginBottom: 12 }}>Comments ({comments.length})</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 14 }}>
                {comments.map(c => (
                  <div key={c.id} style={{ display: 'flex', gap: 10 }}>
                    <img src={c.user_avatar} alt={c.user_name} className="avatar avatar-sm" style={{ marginTop: 2 }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                        <span style={{ fontSize: 12, fontWeight: 600 }}>{c.user_name}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontSize: 11, color: 'var(--text3)' }}>{format(new Date(c.created_at), 'MMM d, h:mm a')}</span>
                          {c.user_id === user.id && <button className="btn btn-ghost btn-sm" onClick={() => removeComment(c.id)} style={{ padding: 2 }}><Trash2 size={11} color="var(--red)" /></button>}
                        </div>
                      </div>
                      <p style={{ fontSize: 13, color: 'var(--text2)', lineHeight: 1.5 }}>{c.content}</p>
                    </div>
                  </div>
                ))}
                {comments.length === 0 && <p style={{ color: 'var(--text3)', fontSize: 13 }}>No comments yet. Start the conversation!</p>}
              </div>
              <form onSubmit={sendComment} style={{ display: 'flex', gap: 8 }}>
                <input placeholder="Write a comment…" value={newComment} onChange={e => setNewComment(e.target.value)} style={{ flex: 1 }} />
                <button type="submit" className="btn btn-primary btn-sm" disabled={sending || !newComment.trim()}><Send size={13} /></button>
              </form>
            </div>
          </div>

          {/* Sidebar */}
          <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div>
              <label className="label"><User size={11} style={{ display: 'inline' }} /> Assignee</label>
              <select value={editing.assignee_id} onChange={e => setEditing(f => ({ ...f, assignee_id: e.target.value }))}>
                <option value="">Unassigned</option>
                {members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label"><Tag size={11} style={{ display: 'inline' }} /> Priority</label>
              <select value={editing.priority} onChange={e => setEditing(f => ({ ...f, priority: e.target.value }))}>
                {PRIORITIES.map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Column</label>
              <select value={editing.column_id} onChange={e => setEditing(f => ({ ...f, column_id: e.target.value }))}>
                {columns.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label"><Calendar size={11} style={{ display: 'inline' }} /> Due date</label>
              <input type="date" value={editing.due_date} onChange={e => setEditing(f => ({ ...f, due_date: e.target.value }))} />
            </div>

            <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button className="btn btn-primary btn-sm" onClick={save} disabled={saving} style={{ justifyContent: 'center' }}>{saving ? 'Saving…' : 'Save changes'}</button>
              <button className="btn btn-danger btn-sm" onClick={() => { if (confirm('Delete this task?')) { onDelete(task.id); onClose(); } }} style={{ justifyContent: 'center' }}><Trash2 size={13} /> Delete</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
