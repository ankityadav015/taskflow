import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import db from '../models/db.js';
import { signToken, authenticate } from '../middleware/auth.js';

const router = Router();

router.post('/register', (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'All fields required' });
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existing) return res.status(409).json({ error: 'Email already in use' });
  const hashed = bcrypt.hashSync(password, 10);
  const id = uuid();
  const avatar = `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}`;
  db.prepare('INSERT INTO users (id,name,email,password,avatar) VALUES (?,?,?,?,?)').run(id, name, email, hashed, avatar);
  const token = signToken({ id, name, email, avatar });
  res.json({ token, user: { id, name, email, avatar } });
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password)) return res.status(401).json({ error: 'Invalid credentials' });
  const { password: _, ...safe } = user;
  const token = signToken(safe);
  res.json({ token, user: safe });
});

router.get('/me', authenticate, (req, res) => {
  const user = db.prepare('SELECT id,name,email,avatar,created_at FROM users WHERE id = ?').get(req.user.id);
  res.json(user);
});

export default router;
