import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { initWS } from './websocket/ws.js';
import authRoutes from './routes/auth.js';
import projectRoutes from './routes/projects.js';
import taskRoutes from './routes/tasks.js';
import columnRoutes from './routes/columns.js';
import notifRoutes from './routes/notifications.js';

const app = express();
const server = createServer(app);

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/columns', columnRoutes);
app.use('/api/notifications', notifRoutes);

app.get('/api/health', (_, res) => res.json({ ok: true }));

initWS(server);

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`TaskFlow API running on :${PORT}`));
