import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom';
import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api';
import { Zap, Bell, LogOut, Plus, Home, ChevronDown, Check } from 'lucide-react';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [notifs, setNotifs] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);
  const [showUser, setShowUser] = useState(false);
  const notifRef = useRef(null);
  const userRef = useRef(null);

  useEffect(() => {
    api.getNotifications().then(setNotifs).catch(() => {});
    const interval = setInterval(() => api.getNotifications().then(setNotifs).catch(() => {}), 30000);
    return () => clearInterval(interval);
  }, [location]);

  useEffect(() => {
    const handler = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifs(false);
      if (userRef.current && !userRef.current.contains(e.target)) setShowUser(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const unread = notifs.filter(n => !n.read).length;

  const markAllRead = async () => {
    await api.markAllRead();
    setNotifs(n => n.map(x => ({ ...x, read: 1 })));
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <header style={{ background: 'var(--bg2)', borderBottom: '1px solid var(--border)', padding: '0 24px', height: 56, display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 100 }}>
        <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 16 }}>
          <Zap size={20} color="var(--accent)" fill="var(--accent)" />
          TaskFlow
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Link to="/" className="btn btn-ghost btn-sm"><Home size={15} /> Dashboard</Link>

          {/* Notifications */}
          <div ref={notifRef} style={{ position: 'relative' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowNotifs(v => !v)} style={{ position: 'relative' }}>
              <Bell size={16} />
              {unread > 0 && <span style={{ position: 'absolute', top: 2, right: 2, background: 'var(--red)', borderRadius: '50%', width: 8, height: 8 }} />}
            </button>
            {showNotifs && (
              <div className="card scrollbar" style={{ position: 'absolute', right: 0, top: '110%', width: 320, maxHeight: 400, overflowY: 'auto', zIndex: 200 }}>
                <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>Notifications</span>
                  {unread > 0 && <button className="btn btn-ghost btn-sm" onClick={markAllRead} style={{ fontSize: 11 }}><Check size={12} />Mark all read</button>}
                </div>
                {notifs.length === 0 ? (
                  <div style={{ padding: 20, textAlign: 'center', color: 'var(--text3)', fontSize: 13 }}>No notifications</div>
                ) : notifs.map(n => (
                  <div key={n.id} onClick={() => { api.markRead(n.id); setNotifs(ns => ns.map(x => x.id === n.id ? { ...x, read: 1 } : x)); if (n.link) navigate(n.link); setShowNotifs(false); }}
                    style={{ padding: '10px 16px', borderBottom: '1px solid var(--border)', cursor: 'pointer', background: n.read ? 'transparent' : 'rgba(99,102,241,.07)', transition: 'background .15s' }}>
                    <p style={{ fontSize: 13, color: n.read ? 'var(--text2)' : 'var(--text)' }}>{n.message}</p>
                    <p style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{new Date(n.created_at).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* User menu */}
          <div ref={userRef} style={{ position: 'relative' }}>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowUser(v => !v)} style={{ gap: 6 }}>
              <img src={user?.avatar} alt={user?.name} className="avatar avatar-sm" />
              <span style={{ maxWidth: 100, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.name}</span>
              <ChevronDown size={12} />
            </button>
            {showUser && (
              <div className="card" style={{ position: 'absolute', right: 0, top: '110%', width: 180, zIndex: 200 }}>
                <div style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)' }}>
                  <p style={{ fontWeight: 600, fontSize: 13 }}>{user?.name}</p>
                  <p style={{ fontSize: 11, color: 'var(--text3)' }}>{user?.email}</p>
                </div>
                <button className="btn btn-ghost" onClick={() => { logout(); navigate('/login'); }} style={{ width: '100%', justifyContent: 'flex-start', padding: '10px 14px', borderRadius: 0, color: 'var(--red)' }}>
                  <LogOut size={14} /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>
      <main style={{ flex: 1 }}>
        <Outlet />
      </main>
    </div>
  );
}
