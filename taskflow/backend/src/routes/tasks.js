import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import db from '../models/db.js';
import { authenticate } from '../middleware/auth.js';
import { broadcast } from '../websocket/ws.js';

const router = Router();
router.use(authenticate);

const isMember = (projectId, userId) =>
  db.prepare('SELECT 1 FROM project_members WHERE project_id=? AND user_id=?').get(projectId, userId);

const getFullTask = (taskId) => db.prepare(`
  SELECT t.*, u.name as assignee_name, u.avatar as assignee_avatar, c.name as creator_name
  FROM tasks t LEFT JOIN users u ON u.id=t.assignee_id LEFT JOIN users c ON c.id=t.created_by
  WHERE t.id=?
`).get(taskId);

router.post('/', (req, res) => {
  const { column_id, project_id, title, description, priority, due_date, assignee_id } = req.body;
  if (!isMember(project_id, req.user.id)) return res.status(403).json({ error: 'Access denied' });
  const maxPos = db.prepare('SELECT MAX(position) as m FROM tasks WHERE column_id=?').get(column_id);
  const position = (maxPos?.m ?? -1) + 1;
  const id = uuid();
  db.prepare('INSERT INTO tasks (id,column_id,project_id,title,description,priority,due_date,assignee_id,created_by,position) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(id, column_id, project_id, title, description || '', priority || 'medium', due_date || null, assignee_id || null, req.user.id, position);
  if (assignee_id && assignee_id !== req.user.id) {
    db.prepare('INSERT INTO notifications (id,user_id,type,message,link) VALUES (?,?,?,?,?)').run(uuid(), assignee_id, 'task_assigned', `You were assigned "${title}"`, `/projects/${project_id}`);
  }
  const task = getFullTask(id);
  broadcast(project_id, { type: 'TASK_CREATED', task });
  res.status(201).json(task);
});

router.put('/:id', (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id=?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Not found' });
  if (!isMember(task.project_id, req.user.id)) return res.status(403).json({ error: 'Access denied' });
  const { title, description, priority, due_date, assignee_id, column_id, position } = req.body;
  db.prepare('UPDATE tasks SET title=?,description=?,priority=?,due_date=?,assignee_id=?,column_id=?,position=? WHERE id=?')
    .run(title ?? task.title, description ?? task.description, priority ?? task.priority, due_date ?? task.due_date, assignee_id ?? task.assignee_id, column_id ?? task.column_id, position ?? task.position, req.params.id);
  if (assignee_id && assignee_id !== task.assignee_id && assignee_id !== req.user.id) {
    db.prepare('INSERT INTO notifications (id,user_id,type,message,link) VALUES (?,?,?,?,?)').run(uuid(), assignee_id, 'task_assigned', `You were assigned "${task.title}"`, `/projects/${task.project_id}`);
  }
  const updated = getFullTask(req.params.id);
  broadcast(task.project_id, { type: 'TASK_UPDATED', task: updated });
  res.json(updated);
});

router.delete('/:id', (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id=?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Not found' });
  if (!isMember(task.project_id, req.user.id)) return res.status(403).json({ error: 'Access denied' });
  db.prepare('DELETE FROM tasks WHERE id=?').run(req.params.id);
  broadcast(task.project_id, { type: 'TASK_DELETED', taskId: req.params.id, columnId: task.column_id });
  res.json({ success: true });
});

router.post('/reorder', (req, res) => {
  const { project_id, updates } = req.body;
  if (!isMember(project_id, req.user.id)) return res.status(403).json({ error: 'Access denied' });
  const stmt = db.prepare('UPDATE tasks SET column_id=?,position=? WHERE id=?');
  const reorderAll = db.transaction(() => updates.forEach(({ id, column_id, position }) => stmt.run(column_id, position, id)));
  reorderAll();
  broadcast(project_id, { type: 'TASKS_REORDERED', updates });
  res.json({ success: true });
});

router.get('/:id/comments', (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id=?').get(req.params.id);
  if (!task || !isMember(task.project_id, req.user.id)) return res.status(403).json({ error: 'Access denied' });
  const comments = db.prepare('SELECT c.*,u.name as user_name,u.avatar as user_avatar FROM comments c JOIN users u ON u.id=c.user_id WHERE c.task_id=? ORDER BY c.created_at').all(req.params.id);
  res.json(comments);
});

router.post('/:id/comments', (req, res) => {
  const task = db.prepare('SELECT * FROM tasks WHERE id=?').get(req.params.id);
  if (!task || !isMember(task.project_id, req.user.id)) return res.status(403).json({ error: 'Access denied' });
  const { content } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: 'Content required' });
  const id = uuid();
  db.prepare('INSERT INTO comments (id,task_id,user_id,content) VALUES (?,?,?,?)').run(id, req.params.id, req.user.id, content);
  if (task.assignee_id && task.assignee_id !== req.user.id) {
    db.prepare('INSERT INTO notifications (id,user_id,type,message,link) VALUES (?,?,?,?,?)').run(uuid(), task.assignee_id, 'comment', `New comment on "${task.title}"`, `/projects/${task.project_id}`);
  }
  const comment = db.prepare('SELECT c.*,u.name as user_name,u.avatar as user_avatar FROM comments c JOIN users u ON u.id=c.user_id WHERE c.id=?').get(id);
  broadcast(task.project_id, { type: 'COMMENT_ADDED', taskId: req.params.id, comment });
  res.status(201).json(comment);
});

router.delete('/:taskId/comments/:id', (req, res) => {
  const comment = db.prepare('SELECT c.*,t.project_id FROM comments c JOIN tasks t ON t.id=c.task_id WHERE c.id=?').get(req.params.id);
  if (!comment) return res.status(404).json({ error: 'Not found' });
  if (comment.user_id !== req.user.id) return res.status(403).json({ error: 'Access denied' });
  db.prepare('DELETE FROM comments WHERE id=?').run(req.params.id);
  broadcast(comment.project_id, { type: 'COMMENT_DELETED', taskId: req.params.taskId, commentId: req.params.id });
  res.json({ success: true });
});

router.post('/:id/columns', (req, res) => {
  const task = db.prepare('SELECT project_id FROM tasks WHERE id=?').get(req.params.id);
  if (!task) return res.status(404).json({ error: 'Not found' });
  const { name, position } = req.body;
  const project_id = task.project_id;
  if (!isMember(project_id, req.user.id)) return res.status(403).json({ error: 'Access denied' });
  const id = uuid();
  db.prepare('INSERT INTO columns (id,project_id,name,position) VALUES (?,?,?,?)').run(id, project_id, name, position ?? 99);
  res.status(201).json({ id, project_id, name, position });
});

export default router;
