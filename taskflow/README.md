# TaskFlow — Collaborative Project Management

Full-stack Trello/Asana-style project management tool with real-time WebSocket updates.

## Stack
- **Backend**: Node.js + Express + SQLite (better-sqlite3) + WebSockets (ws)
- **Frontend**: React + Vite + @dnd-kit (drag-and-drop) + React Router

## Features
- Auth (register/login with JWT)
- Create/manage group projects with color coding
- Invite members by email
- Kanban board with drag-and-drop task reordering across columns
- Task details: description, priority, assignee, due date
- Comments on tasks
- In-app notifications (assigned tasks, comments, invites)
- Real-time updates via WebSockets (all connected members see changes instantly)

## Quick Start

### Backend
```bash
cd backend
npm install
npm run dev       # runs on :4000
```

### Frontend
```bash
cd frontend
npm install
npm run dev       # runs on :5173
```

Open http://localhost:5173, register an account, and start creating projects.

## Environment Variables (backend)
```
PORT=4000
JWT_SECRET=your_secret_here
CLIENT_URL=http://localhost:5173
```

## Project Structure
```
taskflow/
├── backend/
│   └── src/
│       ├── index.js          # Express server + HTTP/WS
│       ├── models/db.js      # SQLite schema
│       ├── middleware/auth.js
│       ├── routes/
│       │   ├── auth.js
│       │   ├── projects.js
│       │   ├── tasks.js
│       │   ├── columns.js
│       │   └── notifications.js
│       └── websocket/ws.js   # WS room manager + broadcaster
└── frontend/
    └── src/
        ├── App.jsx
        ├── api.js            # All API calls
        ├── context/AuthContext.jsx
        ├── hooks/useWebSocket.js
        ├── pages/
        │   ├── LoginPage.jsx
        │   ├── RegisterPage.jsx
        │   ├── DashboardPage.jsx
        │   └── ProjectPage.jsx
        └── components/
            ├── layout/Layout.jsx
            ├── board/BoardColumn.jsx
            ├── board/MembersPanel.jsx
            └── task/TaskCard.jsx + TaskModal.jsx
```
