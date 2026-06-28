import { useEffect, useRef, useCallback } from 'react';

export const useWebSocket = (projectId, onMessage) => {
  const ws = useRef(null);
  const onMessageRef = useRef(onMessage);
  onMessageRef.current = onMessage;

  const connect = useCallback(() => {
    if (!projectId) return;
    const token = localStorage.getItem('tf_token');
    if (!token) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    ws.current = new WebSocket(`${protocol}//${host}/ws?token=${token}&project=${projectId}`);

    ws.current.onmessage = (e) => {
      try { onMessageRef.current(JSON.parse(e.data)); } catch {}
    };

    ws.current.onclose = (e) => {
      if (e.code !== 1000) setTimeout(connect, 3000);
    };
  }, [projectId]);

  useEffect(() => {
    connect();
    return () => ws.current?.close(1000);
  }, [connect]);
};
