import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import db from '../models/db.js';
import { authenticate } from '../middleware/auth.js';
import { broadcast } from '../websocket/ws.js';

const router = Router();
router.use(authenticate);

const isMember = (projectId, userId) =>
  db.prepare('SELECT 1 FROM project_members WHERE project_id=? AND user_id=?').get(projectId, userId);

router.post('/', (req, res) => {
  const { project_id, name } = req.body;
  if (!isMember(project_id, req.user.id)) return res.status(403).json({ error: 'Access denied' });
  const maxPos = db.prepare('SELECT MAX(position) as m FROM columns WHERE project_id=?').get(project_id);
  const position = (maxPos?.m ?? -1) + 1;
  const id = uuid();
  db.prepare('INSERT INTO columns (id,project_id,name,position) VALUES (?,?,?,?)').run(id, project_id, name, position);
  const col = { id, project_id, name, position };
  broadcast(project_id, { type: 'COLUMN_CREATED', column: col });
  res.status(201).json(col);
});

router.put('/:id', (req, res) => {
  const col = db.prepare('SELECT * FROM columns WHERE id=?').get(req.params.id);
  if (!col) return res.status(404).json({ error: 'Not found' });
  if (!isMember(col.project_id, req.user.id)) return res.status(403).json({ error: 'Access denied' });
  const { name } = req.body;
  db.prepare('UPDATE columns SET name=? WHERE id=?').run(name, req.params.id);
  const updated = { ...col, name };
  broadcast(col.project_id, { type: 'COLUMN_UPDATED', column: updated });
  res.json(updated);
});

router.delete('/:id', (req, res) => {
  const col = db.prepare('SELECT * FROM columns WHERE id=?').get(req.params.id);
  if (!col) return res.status(404).json({ error: 'Not found' });
  if (!isMember(col.project_id, req.user.id)) return res.status(403).json({ error: 'Access denied' });
  db.prepare('DELETE FROM columns WHERE id=?').run(req.params.id);
  broadcast(col.project_id, { type: 'COLUMN_DELETED', columnId: req.params.id });
  res.json({ success: true });
});

export default router;
