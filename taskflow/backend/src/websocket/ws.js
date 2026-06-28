import { WebSocketServer } from 'ws';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'taskflow_secret_key_change_in_prod';

// projectId -> Set of ws clients
const rooms = new Map();

export const initWS = (server) => {
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url, 'http://localhost');
    const token = url.searchParams.get('token');
    const projectId = url.searchParams.get('project');

    try {
      jwt.verify(token, JWT_SECRET);
    } catch {
      ws.close(1008, 'Unauthorized');
      return;
    }

    if (!rooms.has(projectId)) rooms.set(projectId, new Set());
    rooms.get(projectId).add(ws);

    ws.on('close', () => {
      rooms.get(projectId)?.delete(ws);
      if (rooms.get(projectId)?.size === 0) rooms.delete(projectId);
    });

    ws.on('error', () => ws.terminate());
  });

  return wss;
};

export const broadcast = (projectId, data) => {
  const clients = rooms.get(projectId);
  if (!clients) return;
  const msg = JSON.stringify(data);
  for (const ws of clients) {
    if (ws.readyState === 1) ws.send(msg);
  }
};
