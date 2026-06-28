import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import db from '../models/db.js';
import { authenticate } from '../middleware/auth.js';
import { broadcast } from '../websocket/ws.js';

const router = Router();
router.use(authenticate);

const isMember = (projectId, userId) =>
  db.prepare('SELECT 1 FROM project_members WHERE project_id=? AND user_id=?').get(projectId, userId);

router.get('/', (req, res) => {
  const projects = db.prepare(`
    SELECT p.*, u.name as owner_name,
      (SELECT COUNT(*) FROM project_members WHERE project_id=p.id) as member_count
    FROM projects p
    JOIN project_members pm ON pm.project_id=p.id AND pm.user_id=?
    JOIN users u ON u.id=p.owner_id
    ORDER BY p.created_at DESC
  `).all(req.user.id);
  res.json(projects);
});

router.post('/', (req, res) => {
  const { name, description, color } = req.body;
  if (!name) return res.status(400).json({ error: 'Name required' });
  const id = uuid();
  db.prepare('INSERT INTO projects (id,name,description,color,owner_id) VALUES (?,?,?,?,?)').run(id, name, description || '', color || '#6366f1', req.user.id);
  db.prepare('INSERT INTO project_members (project_id,user_id,role) VALUES (?,?,?)').run(id, req.user.id, 'owner');
  const defaultCols = ['To Do', 'In Progress', 'Review', 'Done'];
  defaultCols.forEach((name, i) => db.prepare('INSERT INTO columns (id,project_id,name,position) VALUES (?,?,?,?)').run(uuid(), id, name, i));
  const project = db.prepare('SELECT * FROM projects WHERE id=?').get(id);
  res.status(201).json(project);
});

router.get('/:id', (req, res) => {
  if (!isMember(req.params.id, req.user.id)) return res.status(403).json({ error: 'Access denied' });
  const project = db.prepare('SELECT p.*, u.name as owner_name FROM projects p JOIN users u ON u.id=p.owner_id WHERE p.id=?').get(req.params.id);
  if (!project) return res.status(404).json({ error: 'Not found' });
  const columns = db.prepare('SELECT * FROM columns WHERE project_id=? ORDER BY position').all(req.params.id);
  const tasks = db.prepare(`
    SELECT t.*, u.name as assignee_name, u.avatar as assignee_avatar, c.name as creator_name
    FROM tasks t
    LEFT JOIN users u ON u.id=t.assignee_id
    LEFT JOIN users c ON c.id=t.created_by
    WHERE t.project_id=? ORDER BY t.position
  `).all(req.params.id);
  const members = db.prepare(`
    SELECT u.id,u.name,u.email,u.avatar,pm.role FROM users u
    JOIN project_members pm ON pm.user_id=u.id WHERE pm.project_id=?
  `).all(req.params.id);
  res.json({ ...project, columns, tasks, members });
});

router.put('/:id', (req, res) => {
  const m = db.prepare('SELECT role FROM project_members WHERE project_id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!m || m.role !== 'owner') return res.status(403).json({ error: 'Access denied' });
  const { name, description, color } = req.body;
  db.prepare('UPDATE projects SET name=?,description=?,color=? WHERE id=?').run(name, description, color, req.params.id);
  const project = db.prepare('SELECT * FROM projects WHERE id=?').get(req.params.id);
  broadcast(req.params.id, { type: 'PROJECT_UPDATED', project });
  res.json(project);
});

router.delete('/:id', (req, res) => {
  const m = db.prepare('SELECT role FROM project_members WHERE project_id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!m || m.role !== 'owner') return res.status(403).json({ error: 'Access denied' });
  db.prepare('DELETE FROM projects WHERE id=?').run(req.params.id);
  res.json({ success: true });
});

router.post('/:id/members', (req, res) => {
  if (!isMember(req.params.id, req.user.id)) return res.status(403).json({ error: 'Access denied' });
  const { email } = req.body;
  const user = db.prepare('SELECT id,name,email,avatar FROM users WHERE email=?').get(email);
  if (!user) return res.status(404).json({ error: 'User not found' });
  const exists = isMember(req.params.id, user.id);
  if (exists) return res.status(409).json({ error: 'Already a member' });
  db.prepare('INSERT INTO project_members (project_id,user_id,role) VALUES (?,?,?)').run(req.params.id, user.id, 'member');
  const notifId = uuid();
  db.prepare('INSERT INTO notifications (id,user_id,type,message,link) VALUES (?,?,?,?,?)').run(notifId, user.id, 'invite', `You were added to a project`, `/projects/${req.params.id}`);
  broadcast(req.params.id, { type: 'MEMBER_ADDED', user: { ...user, role: 'member' } });
  res.json({ ...user, role: 'member' });
});

router.delete('/:id/members/:userId', (req, res) => {
  const m = db.prepare('SELECT role FROM project_members WHERE project_id=? AND user_id=?').get(req.params.id, req.user.id);
  if (!m || (m.role !== 'owner' && req.user.id !== req.params.userId)) return res.status(403).json({ error: 'Access denied' });
  db.prepare('DELETE FROM project_members WHERE project_id=? AND user_id=?').run(req.params.id, req.params.userId);
  broadcast(req.params.id, { type: 'MEMBER_REMOVED', userId: req.params.userId });
  res.json({ success: true });
});

export default router;
