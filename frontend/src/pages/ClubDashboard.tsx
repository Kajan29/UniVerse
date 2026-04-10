import { useState, useEffect } from 'react';
import { clubPositionService } from '../services/clubPositionService';
import type { ClubSummary, HighPositionHolder, PositionHolder } from '../types/clubManagement';
import { getPositionColor } from '../types/clubManagement';
import { Skeleton } from '../components/ui/skeleton';

interface FixResult {
  totalFixed: number;
  clubDuplicatesFixed: number;
  crossClubDuplicatesFixed: number;
  details: { description: string; action: string }[];
}

export default function ClubDashboard() {
  const [clubSummaries, setClubSummaries] = useState<ClubSummary[]>([]);
  const [highPositionHolders, setHighPositionHolders] = useState<HighPositionHolder[]>([]);
  const [selectedClub, setSelectedClub] = useState<string | null>(null);
  const [clubMembers, setClubMembers] = useState<PositionHolder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fixResult, setFixResult] = useState<FixResult | null>(null);
  const [fixing, setFixing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');
      const [summaries, holders] = await Promise.all([
        clubPositionService.getAllClubSummaries(),
        clubPositionService.getAllHighPositionHolders(),
      ]);
      setClubSummaries(summaries);
      setHighPositionHolders(holders);
    } catch (err) {
      console.error('Failed to load data:', err);
      setError('Failed to load club data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleFixDuplicates = async () => {
    if (!confirm('This will demote duplicate high position holders to Member. Continue?')) return;
    
    try {
      setFixing(true);
      setFixResult(null);
      const result = await clubPositionService.fixDuplicateHighPositions();
      setFixResult(result);
      // Reload data after fix
      await loadData();
    } catch (err) {
      console.error('Failed to fix duplicates:', err);
      setError('Failed to fix duplicate positions. Please try again.');
    } finally {
      setFixing(false);
    }
  };

  const loadClubMembers = async (clubType: string) => {
    try {
      setSelectedClub(clubType);
      const members = await clubPositionService.getClubMembers(clubType);
      setClubMembers(members);
    } catch (err) {
      console.error('Failed to load members:', err);
    }
  };

  const getTotalStats = () => {
    const totalMembers = clubSummaries.reduce((sum, s) => sum + s.totalMembers, 0);
    const totalHighPositions = highPositionHolders.length;
    const availableHighPositions = clubSummaries.reduce((sum, s) => {
      let available = 0;
      if (s.presidentAvailable) available++;
      if (s.vicePresidentAvailable) available++;
      if (s.secretaryAvailable) available++;
      if (s.treasurerAvailable) available++;
      return sum + available;
    }, 0);
    
    return { totalMembers, totalHighPositions, availableHighPositions };
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '24px' }}>
        <div style={{ marginBottom: '24px' }} className="space-y-2">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-4 w-64" />
        </div>
        {/* Stats row */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '24px' }}>
          {[1, 2, 3].map((i) => (
            <div key={i} style={{ padding: '16px', borderRadius: '8px', border: '1px solid #e5e7eb', background: '#fff' }} className="space-y-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-8 w-12" />
            </div>
          ))}
        </div>
        {/* Table skeleton */}
        <div style={{ borderRadius: '8px', border: '1px solid #e5e7eb', overflow: 'hidden' }}>
          <div style={{ padding: '12px 16px', background: '#f9fafb', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
            {[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-4" />)}
          </div>
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} style={{ padding: '12px 16px', borderTop: '1px solid #e5e7eb', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
              {[1, 2, 3, 4].map((j) => <Skeleton key={j} className="h-4" />)}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container" style={{ padding: '24px' }}>
        <div style={{
          padding: '16px',
          backgroundColor: '#fee2e2',
          color: '#991b1b',
          borderRadius: '8px',
          marginBottom: '16px',
        }}>
          {error}
        </div>
        <button onClick={loadData} style={{
          padding: '10px 20px',
          backgroundColor: '#2563eb',
          color: '#fff',
          border: 'none',
          borderRadius: '6px',
          cursor: 'pointer',
        }}>
          Retry
        </button>
      </div>
    );
  }

  const stats = getTotalStats();

  return (
    <div className="container" style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h1 style={{ margin: 0 }}>Club Dashboard</h1>
          <p style={{ color: '#666', marginTop: '8px' }}>
            Overview of all clubs, positions, and members across the system.
          </p>
        </div>
        <button
          onClick={handleFixDuplicates}
          disabled={fixing}
          style={{
            padding: '10px 20px',
            backgroundColor: fixing ? '#9ca3af' : '#dc2626',
            color: '#fff',
            border: 'none',
            borderRadius: '6px',
            cursor: fixing ? 'not-allowed' : 'pointer',
            fontWeight: 500,
          }}
        >
          {fixing ? 'Fixing...' : 'Fix Duplicate Positions'}
        </button>
      </div>

      {/* Fix Result Message */}
      {fixResult && (
        <div style={{
          padding: '16px',
          backgroundColor: fixResult.totalFixed > 0 ? '#dcfce7' : '#f3f4f6',
          color: fixResult.totalFixed > 0 ? '#166534' : '#374151',
          borderRadius: '8px',
          marginBottom: '24px',
        }}>
          <strong>Fix Results: </strong>
          {fixResult.totalFixed === 0 ? (
            'No duplicate positions found. Data is clean!'
          ) : (
            <>
              Fixed {fixResult.totalFixed} duplicate(s) - {fixResult.clubDuplicatesFixed} within clubs, {fixResult.crossClubDuplicatesFixed} cross-club.
              <ul style={{ margin: '8px 0 0', paddingLeft: '20px' }}>
                {fixResult.details.map((d, i) => (
                  <li key={i}>{d.description}: {d.action}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {/* Overall Stats */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '16px',
        marginBottom: '24px',
      }}>
        <StatCard
          label="Total Club Members"
          value={stats.totalMembers}
          color="#3b82f6"
        />
        <StatCard
          label="Active Clubs"
          value={clubSummaries.length}
          color="#22c55e"
        />
        <StatCard
          label="High Position Holders"
          value={stats.totalHighPositions}
          color="#f97316"
        />
        <StatCard
          label="Available High Positions"
          value={stats.availableHighPositions}
          color="#8b5cf6"
        />
      </div>

      {/* Club Cards */}
      <div style={{ marginBottom: '32px' }}>
        <h2 style={{ marginBottom: '16px' }}>Club Overview</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px' }}>
          {clubSummaries.map((summary) => (
            <div
              key={summary.clubType}
              className="card"
              style={{
                padding: '20px',
                cursor: 'pointer',
                border: selectedClub === summary.clubType ? '2px solid #3b82f6' : '1px solid #e5e7eb',
                transition: 'transform 0.2s, box-shadow 0.2s',
              }}
              onClick={() => loadClubMembers(summary.clubType)}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
                <h3 style={{ margin: 0 }}>{summary.clubName}</h3>
                <span style={{
                  padding: '4px 12px',
                  borderRadius: '16px',
                  fontSize: '13px',
                  backgroundColor: '#e0e7ff',
                  color: '#3730a3',
                  fontWeight: 500,
                }}>
                  {summary.totalMembers} members
                </span>
              </div>

              {/* Position Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                <PositionBadge
                  position="President"
                  holder={summary.president}
                  available={summary.presidentAvailable}
                />
                <PositionBadge
                  position="Vice President"
                  holder={summary.vicePresident}
                  available={summary.vicePresidentAvailable}
                />
                <PositionBadge
                  position="Secretary"
                  holder={summary.secretary}
                  available={summary.secretaryAvailable}
                />
                <PositionBadge
                  position="Treasurer"
                  holder={summary.treasurer}
                  available={summary.treasurerAvailable}
                />
              </div>

              <div style={{
                marginTop: '12px',
                paddingTop: '12px',
                borderTop: '1px solid #e5e7eb',
                fontSize: '13px',
                color: '#666',
              }}>
                Regular Members: {summary.regularMemberCount}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Selected Club Members */}
      {selectedClub && clubMembers.length > 0 && (
        <div style={{ marginBottom: '32px' }}>
          <h2 style={{ marginBottom: '16px' }}>
            {clubSummaries.find(s => s.clubType === selectedClub)?.clubName} - All Members
          </h2>
          <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#f9fafb' }}>
                  <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb' }}>Name</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb' }}>Email</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb' }}>Position</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb' }}>Department</th>
                  <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb' }}>Joined</th>
                </tr>
              </thead>
              <tbody>
                {clubMembers.map((member) => (
                  <tr key={member.userId} style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '12px 16px' }}>{member.fullName}</td>
                    <td style={{ padding: '12px 16px', color: '#666' }}>{member.email}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 10px',
                        borderRadius: '16px',
                        backgroundColor: `${getPositionColor(member.position)}20`,
                        color: getPositionColor(member.position),
                        fontSize: '13px',
                        fontWeight: 500,
                      }}>
                        <span style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor: getPositionColor(member.position),
                        }} />
                        {member.positionDisplayName}
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px', color: '#666' }}>{member.department || '-'}</td>
                    <td style={{ padding: '12px 16px', color: '#666' }}>
                      {new Date(member.joinedAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* High Position Holders Table */}
      <div>
        <h2 style={{ marginBottom: '16px' }}>All High Position Holders</h2>
        <p style={{ color: '#666', marginBottom: '16px', fontSize: '14px' }}>
          Users holding leadership positions (President, Vice President, Secretary, Treasurer) across all clubs.
          Each user can only hold ONE high position across ALL clubs.
        </p>
        <div className="card" style={{ padding: '0', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#f9fafb' }}>
                <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb' }}>Name</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb' }}>Email</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb' }}>Club</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', borderBottom: '1px solid #e5e7eb' }}>Position</th>
              </tr>
            </thead>
            <tbody>
              {highPositionHolders.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ padding: '24px', textAlign: 'center', color: '#666' }}>
                    No high position holders yet.
                  </td>
                </tr>
              ) : (
                highPositionHolders.map((holder) => (
                  <tr key={`${holder.userId}-${holder.clubType}`} style={{ borderBottom: '1px solid #e5e7eb' }}>
                    <td style={{ padding: '12px 16px', fontWeight: 500 }}>{holder.fullName}</td>
                    <td style={{ padding: '12px 16px', color: '#666' }}>{holder.email}</td>
                    <td style={{ padding: '12px 16px' }}>{holder.clubName}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        padding: '4px 10px',
                        borderRadius: '16px',
                        backgroundColor: `${getPositionColor(holder.position)}20`,
                        color: getPositionColor(holder.position),
                        fontSize: '13px',
                        fontWeight: 500,
                      }}>
                        <span style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          backgroundColor: getPositionColor(holder.position),
                        }} />
                        {holder.positionDisplayName}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Business Rules Info */}
      <div className="card" style={{ padding: '20px', marginTop: '24px', backgroundColor: '#f0f9ff' }}>
        <h3 style={{ margin: '0 0 12px 0', color: '#1e40af' }}>Business Rules</h3>
        <ul style={{ margin: 0, paddingLeft: '20px', color: '#1e40af', lineHeight: '1.8' }}>
          <li><strong>High Position Restriction:</strong> A user holding a high position (President, Vice President, Secretary, Treasurer) in one club cannot hold any high position in another club.</li>
          <li><strong>One Per Club:</strong> Each high position can only be held by ONE person per club.</li>
          <li><strong>Member Rule:</strong> A user with a high position in one club can still be a regular Member in other clubs.</li>
          <li><strong>Multiple Memberships:</strong> Users can be regular Members in multiple clubs simultaneously.</li>
        </ul>
      </div>
    </div>
  );
}

// Stat Card Component
function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="card" style={{
      padding: '20px',
      borderLeft: `4px solid ${color}`,
    }}>
      <div style={{ fontSize: '32px', fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: '14px', color: '#666', marginTop: '4px' }}>{label}</div>
    </div>
  );
}

// Position Badge Component
function PositionBadge({
  position,
  holder,
  available,
}: {
  position: string;
  holder?: { fullName: string } | null;
  available: boolean;
}) {
  const color = getPositionColor(position.replace(' ', ''));
  
  return (
    <div style={{
      padding: '8px 10px',
      borderRadius: '6px',
      backgroundColor: available ? '#f9fafb' : '#fff',
      border: '1px solid #e5e7eb',
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        marginBottom: '4px',
      }}>
        <span style={{
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          backgroundColor: color,
        }} />
        <span style={{ fontSize: '12px', fontWeight: 500, color: '#374151' }}>
          {position}
        </span>
      </div>
      <div style={{ fontSize: '11px', color: holder ? '#374151' : '#22c55e', paddingLeft: '14px' }}>
        {holder ? holder.fullName : 'Available'}
      </div>
    </div>
  );
}
