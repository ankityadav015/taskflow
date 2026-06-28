import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DndContext, DragOverlay, closestCorners, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove } from '@dnd-kit/sortable';
import { api } from '../api';
import BoardColumn from '../components/board/BoardColumn';
import TaskCard from '../components/task/TaskCard';
import TaskModal from '../components/task/TaskModal';
import MembersPanel from '../components/board/MembersPanel';
import { useWebSocket } from '../hooks/useWebSocket';
import { Plus, Settings, Users, ArrowLeft, Wifi, WifiOff } from 'lucide-react';

export default function ProjectPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [columns, setColumns] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTask, setActiveTask] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [showMembers, setShowMembers] = useState(false);
  const [addingCol, setAddingCol] = useState(false);
  const [colName, setColName] = useState('');
  const [wsConnected, setWsConnected] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));

  useEffect(() => {
    api.getProject(id).then(data => {
      setProject(data);
      setColumns(data.columns);
      setTasks(data.tasks);
      setMembers(data.members);
    }).catch(() => navigate('/')).finally(() => setLoading(false));
  }, [id]);

  const handleWsMessage = useCallback((msg) => {
    setWsConnected(true);
    switch (msg.type) {
      case 'TASK_CREATED': setTasks(ts => [...ts, msg.task]); break;
      case 'TASK_UPDATED': setTasks(ts => ts.map(t => t.id === msg.task.id ? msg.task : t)); break;
      case 'TASK_DELETED': setTasks(ts => ts.filter(t => t.id !== msg.taskId)); break;
      case 'TASKS_REORDERED': setTasks(ts => {
        const map = Object.fromEntries(msg.updates.map(u => [u.id, u]));
        return ts.map(t => map[t.id] ? { ...t, ...map[t.id] } : t);
      }); break;
      case 'COLUMN_CREATED': setColumns(cs => [...cs, msg.column]); break;
      case 'COLUMN_UPDATED': setColumns(cs => cs.map(c => c.id === msg.column.id ? msg.column : c)); break;
      case 'COLUMN_DELETED': setColumns(cs => cs.filter(c => c.id !== msg.columnId)); setTasks(ts => ts.filter(t => t.column_id !== msg.columnId)); break;
      case 'MEMBER_ADDED': setMembers(ms => [...ms, msg.user]); break;
      case 'MEMBER_REMOVED': setMembers(ms => ms.filter(m => m.id !== msg.userId)); break;
    }
  }, []);

  useWebSocket(id, handleWsMessage);

  const getColumnTasks = (colId) => tasks.filter(t => t.column_id === colId).sort((a, b) => a.position - b.position);

  const addTask = async (column_id, title) => {
    const task = await api.createTask({ column_id, project_id: id, title });
    setTasks(ts => [...ts, task]);
  };

  const addColumn = async (e) => {
    e.preventDefault();
    if (!colName.trim()) return;
    const col = await api.createColumn({ project_id: id, name: colName.trim() });
    setColumns(cs => [...cs, col]);
    setColName('');
    setAddingCol(false);
  };

  const renameColumn = async (colId, name) => {
    const col = await api.updateColumn(colId, { name });
    setColumns(cs => cs.map(c => c.id === colId ? col : c));
  };

  const deleteColumn = async (colId) => {
    await api.deleteColumn(colId);
    setColumns(cs => cs.filter(c => c.id !== colId));
    setTasks(ts => ts.filter(t => t.column_id !== colId));
  };

  const updateTask = (updated) => setTasks(ts => ts.map(t => t.id === updated.id ? updated : t));
  const deleteTask = async (taskId) => {
    await api.deleteTask(taskId);
    setTasks(ts => ts.filter(t => t.id !== taskId));
  };

  const onDragStart = ({ active }) => setActiveTask(tasks.find(t => t.id === active.id) || null);

  const onDragEnd = async ({ active, over }) => {
    setActiveTask(null);
    if (!over) return;
    const taskId = active.id;
    const overId = over.id;
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    let newColId = task.column_id;
    if (columns.find(c => c.id === overId)) newColId = overId;
    else { const overTask = tasks.find(t => t.id === overId); if (overTask) newColId = overTask.column_id; }

    const colTasks = tasks.filter(t => t.column_id === newColId && t.id !== taskId).sort((a, b) => a.position - b.position);
    const overTaskIdx = colTasks.findIndex(t => t.id === overId);
    const newColTasks = overTaskIdx >= 0 ? [...colTasks.slice(0, overTaskIdx + 1), { ...task, column_id: newColId }, ...colTasks.slice(overTaskIdx + 1)] : [...colTasks, { ...task, column_id: newColId }];
    const updates = newColTasks.map((t, i) => ({ id: t.id, column_id: newColId, position: i }));
    setTasks(ts => { const others = ts.filter(t => t.column_id !== newColId && t.id !== taskId); return [...others, ...newColTasks]; });
    await api.reorderTasks({ project_id: id, updates });
  };

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: 'calc(100vh - 56px)', color: 'var(--text2)' }}>Loading board…</div>;
  if (!project) return null;

  return (
    <div style={{ height: 'calc(100vh - 56px)', display: 'flex', flexDirection: 'column' }}>
      {/* Board header */}
      <div style={{ padding: '14px 24px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 12, background: 'var(--bg2)', flexShrink: 0 }}>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/')}><ArrowLeft size={15} /></button>
        <div style={{ width: 10, height: 10, borderRadius: '50%', background: project.color }} />
        <h1 style={{ fontWeight: 700, fontSize: 16, flex: 1 }}>{project.name}</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {members.slice(0, 5).map(m => <img key={m.id} src={m.avatar} alt={m.name} className="avatar avatar-sm" style={{ marginLeft: -6, border: '2px solid var(--bg2)' }} title={m.name} />)}
        </div>
        <button className="btn btn-ghost btn-sm" onClick={() => setShowMembers(v => !v)}><Users size={15} /> Members</button>
        <div title={wsConnected ? 'Real-time connected' : 'Connecting…'} style={{ color: wsConnected ? 'var(--green)' : 'var(--text3)' }}>
          {wsConnected ? <Wifi size={14} /> : <WifiOff size={14} />}
        </div>
      </div>

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Board */}
        <div className="scrollbar" style={{ flex: 1, overflowX: 'auto', padding: '20px 24px', display: 'flex', gap: 16, alignItems: 'flex-start' }}>
          <DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={onDragStart} onDragEnd={onDragEnd}>
            {columns.map(col => (
              <BoardColumn key={col.id} column={col} tasks={getColumnTasks(col.id)} members={members} onAddTask={addTask} onTaskClick={setSelectedTask} onRename={renameColumn} onDelete={deleteColumn} />
            ))}
            <DragOverlay>{activeTask && <TaskCard task={activeTask} onClick={() => {}} />}</DragOverlay>
          </DndContext>

          {/* Add column */}
          <div style={{ width: 272, flexShrink: 0 }}>
            {addingCol ? (
              <form onSubmit={addColumn} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <input autoFocus placeholder="Column name…" value={colName} onChange={e => setColName(e.target.value)} onKeyDown={e => e.key === 'Escape' && setAddingCol(false)} />
                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="submit" className="btn btn-primary btn-sm" style={{ flex: 1, justifyContent: 'center' }}>Add</button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAddingCol(false)}>Cancel</button>
                </div>
              </form>
            ) : (
              <button className="btn btn-ghost" onClick={() => setAddingCol(true)} style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--text3)', border: '1px dashed var(--border)', borderRadius: 8, padding: '10px 14px' }}>
                <Plus size={15} /> Add column
              </button>
            )}
          </div>
        </div>

        {/* Members panel */}
        {showMembers && (
          <div className="card" style={{ width: 260, flexShrink: 0, borderRadius: 0, borderTop: 0, borderBottom: 0, borderRight: 0, padding: 20, overflowY: 'auto' }}>
            <MembersPanel project={project} members={members} onMembersChange={setMembers} />
          </div>
        )}
      </div>

      {selectedTask && (
        <TaskModal task={selectedTask} columns={columns} members={members}
          onClose={() => setSelectedTask(null)}
          onUpdate={(t) => { updateTask(t); setSelectedTask(t); }}
          onDelete={deleteTask} />
      )}
    </div>
  );
}
