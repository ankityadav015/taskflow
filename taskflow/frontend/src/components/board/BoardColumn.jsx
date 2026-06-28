import { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import TaskCard from '../task/TaskCard';
import { Plus, MoreHorizontal, X, Check, Trash2 } from 'lucide-react';

export default function BoardColumn({ column, tasks, members, onAddTask, onTaskClick, onRename, onDelete }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id });
  const [showMenu, setShowMenu] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState(column.name);
  const [addingTask, setAddingTask] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');

  const submitTask = (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    onAddTask(column.id, taskTitle.trim());
    setTaskTitle('');
    setAddingTask(false);
  };

  const submitRename = () => {
    if (newName.trim() && newName !== column.name) onRename(column.id, newName.trim());
    setRenaming(false);
  };

  return (
    <div style={{ width: 272, flexShrink: 0, display: 'flex', flexDirection: 'column', maxHeight: 'calc(100vh - 140px)' }}>
      {/* Column header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10, padding: '0 4px' }}>
        {renaming ? (
          <div style={{ flex: 1, display: 'flex', gap: 6 }}>
            <input autoFocus value={newName} onChange={e => setNewName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') submitRename(); if (e.key === 'Escape') setRenaming(false); }} style={{ flex: 1, padding: '4px 8px', fontSize: 13 }} />
            <button className="btn btn-ghost btn-sm" onClick={submitRename}><Check size={13} /></button>
            <button className="btn btn-ghost btn-sm" onClick={() => setRenaming(false)}><X size={13} /></button>
          </div>
        ) : (
          <>
            <h3 style={{ fontWeight: 600, fontSize: 13, flex: 1 }}>{column.name}</h3>
            <span style={{ fontSize: 11, color: 'var(--text3)', background: 'var(--bg3)', padding: '1px 7px', borderRadius: 99 }}>{tasks.length}</span>
            <div style={{ position: 'relative' }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setShowMenu(v => !v)} style={{ padding: 4 }}><MoreHorizontal size={14} /></button>
              {showMenu && (
                <div className="card" style={{ position: 'absolute', right: 0, top: '110%', width: 150, zIndex: 100 }}>
                  <button className="btn btn-ghost" onClick={() => { setRenaming(true); setShowMenu(false); }} style={{ width: '100%', justifyContent: 'flex-start', padding: '8px 12px', borderRadius: 0, fontSize: 13 }}>Rename</button>
                  <button className="btn btn-ghost" onClick={() => { if (confirm('Delete column and all tasks?')) { onDelete(column.id); } setShowMenu(false); }} style={{ width: '100%', justifyContent: 'flex-start', padding: '8px 12px', borderRadius: 0, fontSize: 13, color: 'var(--red)' }}><Trash2 size={12} /> Delete</button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Tasks */}
      <div ref={setNodeRef} className="scrollbar"
        style={{ flex: 1, overflowY: 'auto', padding: '4px 4px', display: 'flex', flexDirection: 'column', gap: 8, background: isOver ? 'rgba(99,102,241,.05)' : 'transparent', borderRadius: 8, transition: 'background .15s', minHeight: 60 }}>
        <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map(task => (
            <TaskCard key={task.id} task={task} onClick={() => onTaskClick(task)} />
          ))}
        </SortableContext>
      </div>

      {/* Add task */}
      <div style={{ marginTop: 8, padding: '0 4px' }}>
        {addingTask ? (
          <form onSubmit={submitTask} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <input autoFocus placeholder="Task title…" value={taskTitle} onChange={e => setTaskTitle(e.target.value)} onKeyDown={e => e.key === 'Escape' && setAddingTask(false)} style={{ fontSize: 13 }} />
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="submit" className="btn btn-primary btn-sm" style={{ flex: 1, justifyContent: 'center' }} disabled={!taskTitle.trim()}>Add</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAddingTask(false)}><X size={13} /></button>
            </div>
          </form>
        ) : (
          <button className="btn btn-ghost btn-sm" onClick={() => setAddingTask(true)} style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--text3)' }}>
            <Plus size={14} /> Add task
          </button>
        )}
      </div>
    </div>
  );
}
