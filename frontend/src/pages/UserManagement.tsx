import { useEffect, useState } from 'react';
import { adminService } from '../services/adminService';
import type { UserListItem, BulkImportPreview, BulkImportResult } from '../types/user';

function UserManagement() {
  const [users, setUsers] = useState<UserListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [showCreate, setShowCreate] = useState(false);
  const [showBulk, setShowBulk] = useState(false);

  // Create form
  const [form, setForm] = useState({ email: '', firstName: '', lastName: '', departmentId: 1, phoneNumber: '', gender: '' });
  const [createLoading, setCreateLoading] = useState(false);
  const [createMsg, setCreateMsg] = useState('');

  // Bulk import
  const [bulkFile, setBulkFile] = useState<File | null>(null);
  const [bulkPreview, setBulkPreview] = useState<BulkImportPreview | null>(null);
  const [bulkResult, setBulkResult] = useState<BulkImportResult | null>(null);
  const [bulkLoading, setBulkLoading] = useState(false);

  useEffect(() => { loadUsers(); }, []);

  const loadUsers = async () => {
    try {
      setLoading(true);
      const data = await adminService.getAllUsers();
      setUsers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    if (filter === 'all') return true;
    return u.userType.toLowerCase() === filter;
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateLoading(true);
    setCreateMsg('');
    try {
      await adminService.createStudent(form);
      setCreateMsg('Student created! Credentials sent via email.');
      setForm({ email: '', firstName: '', lastName: '', departmentId: 1, phoneNumber: '', gender: '' });
      loadUsers();
    } catch (err: any) {
      setCreateMsg(err.response?.data?.message || 'Failed to create student.');
    } finally {
      setCreateLoading(false);
    }
  };

  const handlePreview = async () => {
    if (!bulkFile) return;
    setBulkLoading(true);
    try {
      const preview = await adminService.previewBulkImport(bulkFile);
      setBulkPreview(preview);
    } catch (err: any) {
      console.error(err);
    } finally {
      setBulkLoading(false);
    }
  };

  const handleBulkImport = async () => {
    if (!bulkFile) return;
    setBulkLoading(true);
    try {
      const result = await adminService.bulkImportStudents(bulkFile);
      setBulkResult(result);
      setBulkPreview(null);
      loadUsers();
    } catch (err: any) {
      console.error(err);
    } finally {
      setBulkLoading(false);
    }
  };

  const toggleActive = async (user: UserListItem) => {
    try {
      if (user.isActive) {
        await adminService.deactivateUser(user.userType, user.id);
      } else {
        await adminService.activateUser(user.userType, user.id);
      }
      loadUsers();
    } catch (err) {
      console.error(err);
    }
  };

  const deleteUser = async (user: UserListItem) => {
    if (!confirm(`Delete ${user.firstName} ${user.lastName}?`)) return;
    try {
      await adminService.deleteUser(user.userType, user.id);
      loadUsers();
    } catch (err) {
      console.error(err);
    }
  };

  const getRoleBadge = (user: UserListItem) => {
    const badges: JSX.Element[] = [];
    const baseStyle = { padding: '2px 8px', borderRadius: '12px', fontSize: '11px', fontWeight: 'bold' as const, marginRight: '4px' };

    if (user.userType === 'Admin')
      badges.push(<span key="admin" style={{ ...baseStyle, background: '#e74c3c', color: '#fff' }}>Admin</span>);
    else if (user.userType === 'Faculty')
      badges.push(<span key="faculty" style={{ ...baseStyle, background: '#8e44ad', color: '#fff' }}>Faculty</span>);
    else
      badges.push(<span key="student" style={{ ...baseStyle, background: '#27ae60', color: '#fff' }}>Student</span>);

    user.clubMemberships?.forEach((cm, i) => {
      const [club, pos] = cm.split(':');
      const color = pos === 'president' ? '#8e44ad' : pos === 'vice_president' ? '#e67e22' : pos === 'secretary' ? '#2980b9' : '#95a5a6';
      badges.push(
        <span key={`club-${i}`} style={{ ...baseStyle, background: color, color: '#fff' }}>
          {club} • {pos.replace('_', ' ')}
        </span>
      );
    });

    return badges;
  };

  return (
    <div className="container" style={{ padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1>User Management</h1>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={() => { setShowCreate(!showCreate); setShowBulk(false); }}
            style={{ padding: '8px 16px', background: '#4a90d9', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
            ➕ Create Student
          </button>
          <button onClick={() => { setShowBulk(!showBulk); setShowCreate(false); }}
            style={{ padding: '8px 16px', background: '#27ae60', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
            📤 Bulk Import
          </button>
        </div>
      </div>

      {/* Create Student Form */}
      {showCreate && (
        <div className="card" style={{ padding: '24px', marginBottom: '24px' }}>
          <h3 style={{ marginBottom: '16px' }}>Create Student Account</h3>
          {createMsg && <p style={{ color: createMsg.includes('created') ? '#27ae60' : '#e74c3c', marginBottom: '12px' }}>{createMsg}</p>}
          <form onSubmit={handleCreate} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <input placeholder="Email *" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="form-input" />
            <input placeholder="First Name *" required value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} className="form-input" />
            <input placeholder="Last Name *" required value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} className="form-input" />
            <input placeholder="Department ID" type="number" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: parseInt(e.target.value) || 1 })} className="form-input" />
            <input placeholder="Phone" value={form.phoneNumber} onChange={(e) => setForm({ ...form, phoneNumber: e.target.value })} className="form-input" />
            <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })} className="form-input">
              <option value="">Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
            <button type="submit" disabled={createLoading}
              style={{ gridColumn: 'span 2', padding: '10px', background: '#4a90d9', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
              {createLoading ? 'Creating...' : 'Create & Send Credentials'}
            </button>
          </form>
          <p style={{ color: '#888', fontSize: '13px', marginTop: '8px' }}>
            System will auto-generate username & password and send via email.
          </p>
        </div>
      )}

      {/* Bulk Import */}
      {showBulk && (
        <div className="card" style={{ padding: '24px', marginBottom: '24px' }}>
          <h3 style={{ marginBottom: '16px' }}>📤 Bulk Import Students</h3>
          <p style={{ color: '#666', marginBottom: '12px' }}>Upload a CSV or Excel file with columns: Email, FirstName, LastName, DepartmentId</p>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '16px' }}>
            <input type="file" accept=".csv,.xlsx,.xls" onChange={(e) => { setBulkFile(e.target.files?.[0] || null); setBulkPreview(null); setBulkResult(null); }} />
            <button onClick={handlePreview} disabled={!bulkFile || bulkLoading}
              style={{ padding: '8px 16px', background: '#f39c12', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
              {bulkLoading ? 'Processing...' : 'Preview'}
            </button>
          </div>

          {/* Preview Table */}
          {bulkPreview && (
            <div>
              <div style={{ display: 'flex', gap: '16px', marginBottom: '12px' }}>
                <span>Total: <strong>{bulkPreview.totalRows}</strong></span>
                <span style={{ color: '#27ae60' }}>Valid: <strong>{bulkPreview.validRows}</strong></span>
                <span style={{ color: '#e74c3c' }}>Invalid: <strong>{bulkPreview.invalidRows}</strong></span>
              </div>
              <div style={{ maxHeight: '300px', overflow: 'auto', marginBottom: '12px' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
                  <thead>
                    <tr style={{ background: '#f8f9fa' }}>
                      <th style={{ padding: '8px' }}>#</th>
                      <th style={{ padding: '8px' }}>Email</th>
                      <th style={{ padding: '8px' }}>Name</th>
                      <th style={{ padding: '8px' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bulkPreview.rows.map((row) => (
                      <tr key={row.row} style={{ borderTop: '1px solid #eee', background: row.isValid ? '#fff' : '#fff5f5' }}>
                        <td style={{ padding: '8px' }}>{row.row}</td>
                        <td style={{ padding: '8px' }}>{row.email}</td>
                        <td style={{ padding: '8px' }}>{row.firstName} {row.lastName}</td>
                        <td style={{ padding: '8px' }}>
                          {row.isValid
                            ? <span style={{ color: '#27ae60' }}>✅ Valid</span>
                            : <span style={{ color: '#e74c3c' }}>❌ {row.error}</span>}
                          {row.isDuplicate && <span style={{ color: '#f39c12', marginLeft: '4px' }}>(duplicate)</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <button onClick={handleBulkImport} disabled={bulkLoading || bulkPreview.validRows === 0}
                style={{ padding: '10px 24px', background: '#27ae60', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
                {bulkLoading ? 'Importing...' : `Import ${bulkPreview.validRows} Valid Rows`}
              </button>
            </div>
          )}

          {/* Result */}
          {bulkResult && (
            <div style={{ padding: '16px', background: '#d4edda', borderRadius: '8px', marginTop: '12px' }}>
              <p><strong>Import Complete!</strong></p>
              <p>Success: {bulkResult.successCount} | Failed: {bulkResult.failedCount} | Total: {bulkResult.totalRows}</p>
              {bulkResult.errors.length > 0 && (
                <div style={{ marginTop: '8px' }}>
                  <strong>Errors:</strong>
                  <ul style={{ fontSize: '13px', color: '#721c24' }}>
                    {bulkResult.errors.map((e) => <li key={e.row}>Row {e.row} ({e.email}): {e.reason}</li>)}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
        {['all', 'student', 'faculty', 'admin'].map((f) => (
          <button key={f} onClick={() => setFilter(f)}
            style={{ padding: '6px 16px', borderRadius: '20px', border: 'none', cursor: 'pointer',
              background: filter === f ? '#4a90d9' : '#e9ecef', color: filter === f ? '#fff' : '#333' }}>
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Users Table */}
      {loading ? <p>Loading users...</p> : (
        <div style={{ background: '#fff', borderRadius: '8px', overflow: 'auto', boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: '#f8f9fa', textAlign: 'left' }}>
                <th style={{ padding: '12px' }}>Name</th>
                <th style={{ padding: '12px' }}>Email</th>
                <th style={{ padding: '12px' }}>Username</th>
                <th style={{ padding: '12px' }}>Roles</th>
                <th style={{ padding: '12px' }}>Status</th>
                <th style={{ padding: '12px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => (
                <tr key={`${user.userType}-${user.id}`} style={{ borderTop: '1px solid #eee' }}>
                  <td style={{ padding: '12px' }}>
                    <strong>{user.firstName} {user.lastName}</strong>
                    {user.mustChangePassword && <span style={{ color: '#e74c3c', fontSize: '11px', marginLeft: '4px' }}>⚠ must change pw</span>}
                  </td>
                  <td style={{ padding: '12px', color: '#666' }}>{user.email}</td>
                  <td style={{ padding: '12px', fontFamily: 'monospace', color: '#888' }}>{user.username}</td>
                  <td style={{ padding: '12px' }}>{getRoleBadge(user)}</td>
                  <td style={{ padding: '12px' }}>
                    <span style={{ padding: '2px 8px', borderRadius: '12px', fontSize: '12px',
                      background: user.isActive ? '#d4edda' : '#f8d7da', color: user.isActive ? '#155724' : '#721c24' }}>
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button onClick={() => toggleActive(user)} title={user.isActive ? 'Deactivate' : 'Activate'}
                        style={{ padding: '4px 8px', border: '1px solid #ddd', borderRadius: '4px', background: '#fff', cursor: 'pointer', fontSize: '12px' }}>
                        {user.isActive ? '🚫' : '✅'}
                      </button>
                      <button onClick={() => deleteUser(user)} title="Delete"
                        style={{ padding: '4px 8px', border: '1px solid #ddd', borderRadius: '4px', background: '#fff', cursor: 'pointer', fontSize: '12px' }}>
                        🗑️
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredUsers.length === 0 && (
                <tr><td colSpan={6} style={{ padding: '24px', textAlign: 'center', color: '#888' }}>No users found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default UserManagement;
