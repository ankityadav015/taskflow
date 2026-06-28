const BASE = '/api';

const getToken = () => localStorage.getItem('tf_token');

const req = async (method, path, body) => {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(getToken() ? { Authorization: `Bearer ${getToken()}` } : {})
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
};

export const api = {
  // Auth
  register: (b) => req('POST', '/auth/register', b),
  login: (b) => req('POST', '/auth/login', b),
  me: () => req('GET', '/auth/me'),

  // Projects
  getProjects: () => req('GET', '/projects'),
  createProject: (b) => req('POST', '/projects', b),
  getProject: (id) => req('GET', `/projects/${id}`),
  updateProject: (id, b) => req('PUT', `/projects/${id}`, b),
  deleteProject: (id) => req('DELETE', `/projects/${id}`),
  addMember: (id, b) => req('POST', `/projects/${id}/members`, b),
  removeMember: (id, uid) => req('DELETE', `/projects/${id}/members/${uid}`),

  // Tasks
  createTask: (b) => req('POST', '/tasks', b),
  updateTask: (id, b) => req('PUT', `/tasks/${id}`, b),
  deleteTask: (id) => req('DELETE', `/tasks/${id}`),
  reorderTasks: (b) => req('POST', '/tasks/reorder', b),
  getComments: (id) => req('GET', `/tasks/${id}/comments`),
  addComment: (id, b) => req('POST', `/tasks/${id}/comments`, b),
  deleteComment: (taskId, id) => req('DELETE', `/tasks/${taskId}/comments/${id}`),

  // Columns
  createColumn: (b) => req('POST', '/columns', b),
  updateColumn: (id, b) => req('PUT', `/columns/${id}`, b),
  deleteColumn: (id) => req('DELETE', `/columns/${id}`),

  // Notifications
  getNotifications: () => req('GET', '/notifications'),
  markRead: (id) => req('PUT', `/notifications/${id}/read`),
  markAllRead: () => req('PUT', '/notifications/read-all'),
};
