import { useEffect, useState } from 'react';
import { clubService } from '../services/clubService';
import type { Club, ClubMember } from '../types/user';

function ClubManagement() {
  const [clubs, setClubs] = useState<Club[]>([]);
  const [selectedClub, setSelectedClub] = useState<Club | null>(null);
  const [members, setMembers] = useState<ClubMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  // Create/Edit form
  const [form, setForm] = useState({ name: '', description: '' });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formMsg, setFormMsg] = useState('');

  // Assign member
  const [showAssign, setShowAssign] = useState(false);
  const [assignForm, setAssignForm] = useState({ studentId: 0, position: 'member' });
  const [assignMsg, setAssignMsg] = useState('');

  useEffect(() => { loadClubs(); }, []);

  const loadClubs = async () => {
    try {
      setLoading(true);
      const data = await clubService.getAll();
      setClubs(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const selectClub = async (club: Club) => {
    setSelectedClub(club);
    try {
      const m = await clubService.getMembers(club.id);
      setMembers(m);
    } catch (err) {
      console.error(err);
      setMembers([]);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormMsg('');
    try {
      if (editingId) {
        await clubService.update(editingId, form);
        setFormMsg('Club updated!');
      } else {
        await clubService.create(form);
        setFormMsg('Club created!');
      }
      setForm({ name: '', description: '' });
      setEditingId(null);
      setShowCreate(false);
      loadClubs();
    } catch (err: any) {
      setFormMsg(err.response?.data?.message || 'Failed');
    }
  };

  const startEdit = (club: Club) => {
    setForm({ name: club.name, description: club.description });
    setEditingId(club.id);
    setShowCreate(true);
    setSelectedClub(null);
  };

  const deleteClub = async (club: Club) => {
    if (!confirm(`Delete "${club.name}"?`)) return;
    try {
      await clubService.delete(club.id);
      if (selectedClub?.id === club.id) setSelectedClub(null);
      loadClubs();
    } catch (err) {
      console.error(err);
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    setAssignMsg('');
    if (!selectedClub) return;
    try {
      await clubService.assignMember(selectedClub.id, assignForm);
      setAssignMsg('Member assigned!');
      setAssignForm({ studentId: 0, position: 'member' });
      selectClub(selectedClub);
    } catch (err: any) {
      setAssignMsg(err.response?.data?.message || 'Failed');
    }
  };

  const removeMember = async (studentId: number) => {
    if (!selectedClub || !confirm('Remove this member?')) return;
    try {
      await clubService.removeMember(selectedClub.id, studentId);
      selectClub(selectedClub);
    } catch (err) {
      console.error(err);
    }
  };

  const updatePosition = async (studentId: number, position: string) => {
    if (!selectedClub) return;
    try {
      await clubService.updatePosition(selectedClub.id, studentId, { position });
      selectClub(selectedClub);
    } catch (err) {
      console.error(err);
    }
  };

  const posColors: Record<string, string> = {
    president: '#8e44ad',
    vice_president: '#e67e22',
    secretary: '#2980b9',
    member: '#95a5a6',
  };

  return (
    <div className="container" style={{ padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1>Club Management</h1>
        <button onClick={() => { setShowCreate(!showCreate); setEditingId(null); setForm({ name: '', description: '' }); setSelectedClub(null); }}
          style={{ padding: '8px 16px', background: '#4a90d9', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
          ➕ Create Club
        </button>
      </div>

      {/* Create/Edit Form */}
      {showCreate && (
        <div className="card" style={{ padding: '24px', marginBottom: '24px' }}>
          <h3 style={{ marginBottom: '16px' }}>{editingId ? 'Edit Club' : 'Create New Club'}</h3>
          {formMsg && <p style={{ color: formMsg.includes('!') ? '#27ae60' : '#e74c3c', marginBottom: '12px' }}>{formMsg}</p>}
          <form onSubmit={handleSave} style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
            <div style={{ flex: 1 }}>
              <input placeholder="Club Name *" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="form-input" style={{ width: '100%' }} />
            </div>
            <div style={{ flex: 2 }}>
              <input placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="form-input" style={{ width: '100%' }} />
            </div>
            <button type="submit" style={{ padding: '8px 24px', background: '#27ae60', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', whiteSpace: 'nowrap' }}>
              {editingId ? 'Update' : 'Create'}
            </button>
            <button type="button" onClick={() => { setShowCreate(false); setEditingId(null); }}
              style={{ padding: '8px 16px', background: '#e9ecef', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
              Cancel
            </button>
          </form>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: selectedClub ? '1fr 2fr' : '1fr', gap: '24px' }}>
        {/* Club List */}
        <div>
          {loading ? <p>Loading...</p> : clubs.length === 0 ? <p style={{ color: '#888' }}>No clubs yet.</p> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {clubs.map((club) => (
                <div key={club.id} className="card"
                  style={{
                    padding: '16px', cursor: 'pointer',
                    border: selectedClub?.id === club.id ? '2px solid #4a90d9' : '1px solid #eee',
                    borderRadius: '8px', background: '#fff',
                  }}
                  onClick={() => selectClub(club)}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <h4 style={{ margin: 0 }}>{club.name}</h4>
                      <p style={{ margin: '4px 0 0', color: '#666', fontSize: '13px' }}>{club.description || 'No description'}</p>
                      <span style={{ fontSize: '12px', color: '#888' }}>{club.memberCount || 0} members</span>
                    </div>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button onClick={(e) => { e.stopPropagation(); startEdit(club); }}
                        style={{ padding: '4px 8px', border: '1px solid #ddd', borderRadius: '4px', background: '#fff', cursor: 'pointer', fontSize: '12px' }}>
                        ✏️
                      </button>
                      <button onClick={(e) => { e.stopPropagation(); deleteClub(club); }}
                        style={{ padding: '4px 8px', border: '1px solid #ddd', borderRadius: '4px', background: '#fff', cursor: 'pointer', fontSize: '12px' }}>
                        🗑️
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Club Detail / Members */}
        {selectedClub && (
          <div>
            <div className="card" style={{ padding: '24px', marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h2 style={{ margin: 0 }}>{selectedClub.name} – Members</h2>
                <button onClick={() => setShowAssign(!showAssign)}
                  style={{ padding: '6px 16px', background: '#4a90d9', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px' }}>
                  ➕ Add Member
                </button>
              </div>

              {/* Assign Form */}
              {showAssign && (
                <div style={{ padding: '16px', background: '#f8f9fa', borderRadius: '8px', marginBottom: '16px' }}>
                  {assignMsg && <p style={{ color: assignMsg.includes('!') ? '#27ae60' : '#e74c3c', marginBottom: '8px', fontSize: '13px' }}>{assignMsg}</p>}
                  <form onSubmit={handleAssign} style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input type="number" placeholder="Student ID" required value={assignForm.studentId || ''}
                      onChange={(e) => setAssignForm({ ...assignForm, studentId: parseInt(e.target.value) || 0 })}
                      className="form-input" style={{ width: '120px' }} />
                    <select value={assignForm.position} onChange={(e) => setAssignForm({ ...assignForm, position: e.target.value })}
                      className="form-input">
                      <option value="member">Member</option>
                      <option value="president">President</option>
                      <option value="vice_president">Vice President</option>
                      <option value="secretary">Secretary</option>
                    </select>
                    <button type="submit"
                      style={{ padding: '6px 16px', background: '#27ae60', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
                      Assign
                    </button>
                  </form>
                </div>
              )}

              {/* Members Table */}
              {members.length === 0 ? (
                <p style={{ color: '#888' }}>No members yet.</p>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#f8f9fa', textAlign: 'left' }}>
                      <th style={{ padding: '10px' }}>Name</th>
                      <th style={{ padding: '10px' }}>Email</th>
                      <th style={{ padding: '10px' }}>Position</th>
                      <th style={{ padding: '10px' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {members.map((m) => (
                      <tr key={m.studentId} style={{ borderTop: '1px solid #eee' }}>
                        <td style={{ padding: '10px' }}><strong>{m.studentName}</strong></td>
                        <td style={{ padding: '10px', color: '#666' }}>{m.studentEmail}</td>
                        <td style={{ padding: '10px' }}>
                          <select value={m.position}
                            onChange={(e) => updatePosition(m.studentId, e.target.value)}
                            style={{
                              padding: '4px 8px', borderRadius: '12px', border: 'none', cursor: 'pointer',
                              background: posColors[m.position] || '#95a5a6', color: '#fff', fontWeight: 'bold', fontSize: '12px',
                            }}>
                            <option value="member">Member</option>
                            <option value="president">President</option>
                            <option value="vice_president">Vice President</option>
                            <option value="secretary">Secretary</option>
                          </select>
                        </td>
                        <td style={{ padding: '10px' }}>
                          <button onClick={() => removeMember(m.studentId)}
                            style={{ padding: '4px 8px', border: '1px solid #ddd', borderRadius: '4px', background: '#fff', cursor: 'pointer', fontSize: '12px' }}>
                            ❌ Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default ClubManagement;
