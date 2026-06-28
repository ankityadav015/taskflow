import { useState } from 'react';
import { api } from '../../api';
import { UserPlus, X, Crown } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function MembersPanel({ project, members, onMembersChange }) {
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const isOwner = project.owner_id === user.id;

  const addMember = async (e) => {
    e.preventDefault();
    setError('');
    setAdding(true);
    try {
      const m = await api.addMember(project.id, { email });
      onMembersChange([...members, m]);
      setEmail('');
    } catch (err) {
      setError(err.message);
    } finally {
      setAdding(false);
    }
  };

  const removeMember = async (uid) => {
    await api.removeMember(project.id, uid);
    onMembersChange(members.filter(m => m.id !== uid));
  };

  return (
    <div>
      <h3 style={{ fontWeight: 600, fontSize: 14, marginBottom: 14 }}>Members ({members.length})</h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
        {members.map(m => (
          <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src={m.avatar} alt={m.name} className="avatar" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <p style={{ fontSize: 13, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 4 }}>
                {m.name}
                {m.role === 'owner' && <Crown size={11} color="var(--yellow)" />}
              </p>
              <p style={{ fontSize: 11, color: 'var(--text3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.email}</p>
            </div>
            {isOwner && m.id !== user.id && m.role !== 'owner' && (
              <button className="btn btn-ghost btn-sm" onClick={() => removeMember(m.id)} style={{ padding: 4 }}><X size={13} /></button>
            )}
          </div>
        ))}
      </div>
      {isOwner && (
        <form onSubmit={addMember} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <input placeholder="Invite by email" value={email} onChange={e => setEmail(e.target.value)} type="email" required />
          {error && <p className="error-msg">{error}</p>}
          <button type="submit" className="btn btn-primary btn-sm" disabled={adding} style={{ justifyContent: 'center' }}>
            <UserPlus size={13} />{adding ? 'Inviting…' : 'Invite'}
          </button>
        </form>
      )}
    </div>
  );
}
