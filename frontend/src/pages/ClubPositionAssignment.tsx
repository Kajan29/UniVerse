import { useState, useEffect, useCallback } from 'react';
import { clubPositionService } from '../services/clubPositionService';
import { Skeleton } from '../components/ui/skeleton';
import type {
  ClubType,
  UserClubInfo,
  ClubSummary,
  AvailablePositions,
  PositionValidationResult,
} from '../types/clubManagement';
import { getPositionColor } from '../types/clubManagement';

// Debounce hook
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

export default function ClubPositionAssignment() {
  // Data state
  const [clubs, setClubs] = useState<ClubType[]>([]);
  const [clubSummaries, setClubSummaries] = useState<ClubSummary[]>([]);
  
  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<UserClubInfo[]>([]);
  const [searching, setSearching] = useState(false);
  
  // Selection state
  const [selectedUser, setSelectedUser] = useState<UserClubInfo | null>(null);
  const [selectedClub, setSelectedClub] = useState('');
  const [selectedPosition, setSelectedPosition] = useState('');
  const [availablePositions, setAvailablePositions] = useState<AvailablePositions | null>(null);
  
  // Validation state
  const [validation, setValidation] = useState<PositionValidationResult | null>(null);
  const [validating, setValidating] = useState(false);
  
  // UI state
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error' | 'warning'; text: string } | null>(null);
  
  // Debounced search
  const debouncedSearch = useDebounce(searchQuery, 300);

  // Load initial data
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [clubsData, summariesData] = await Promise.all([
          clubPositionService.getClubs(),
          clubPositionService.getAllClubSummaries(),
        ]);
        setClubs(clubsData);
        setClubSummaries(summariesData);
      } catch (err) {
        console.error('Failed to load data:', err);
        setMessage({ type: 'error', text: 'Failed to load data. Please refresh.' });
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Search users
  useEffect(() => {
    const searchUsers = async () => {
      if (!debouncedSearch.trim()) {
        setSearchResults([]);
        return;
      }
      
      try {
        setSearching(true);
        const results = await clubPositionService.searchUsers(debouncedSearch);
        setSearchResults(results);
      } catch (err) {
        console.error('Search failed:', err);
      } finally {
        setSearching(false);
      }
    };
    searchUsers();
  }, [debouncedSearch]);

  // Load available positions when club is selected
  useEffect(() => {
    const loadAvailablePositions = async () => {
      if (!selectedClub) {
        setAvailablePositions(null);
        return;
      }
      
      try {
        const data = await clubPositionService.getAvailablePositions(selectedClub);
        setAvailablePositions(data);
      } catch (err) {
        console.error('Failed to load positions:', err);
      }
    };
    loadAvailablePositions();
  }, [selectedClub]);

  // Validate assignment when all fields are selected
  useEffect(() => {
    const validateAssignment = async () => {
      if (!selectedUser || !selectedClub || !selectedPosition) {
        setValidation(null);
        return;
      }
      
      try {
        setValidating(true);
        const result = await clubPositionService.validateAssignment({
          userId: selectedUser.userId,
          clubType: selectedClub,
          position: selectedPosition,
        });
        setValidation(result);
      } catch (err) {
        console.error('Validation failed:', err);
      } finally {
        setValidating(false);
      }
    };
    validateAssignment();
  }, [selectedUser, selectedClub, selectedPosition]);

  // Select a user
  const handleSelectUser = (user: UserClubInfo) => {
    setSelectedUser(user);
    setSearchQuery('');
    setSearchResults([]);
    setSelectedClub('');
    setSelectedPosition('');
    setValidation(null);
    setMessage(null);
  };

  // Handle position assignment
  const handleAssign = async () => {
    if (!selectedUser || !selectedClub || !selectedPosition) return;
    if (validation && !validation.isValid) return;
    
    try {
      setSubmitting(true);
      const result = await clubPositionService.assignPosition({
        userId: selectedUser.userId,
        clubType: selectedClub,
        position: selectedPosition,
      });
      
      setMessage({ type: 'success', text: result.message });
      
      // Refresh user info and club summaries
      const [updatedUserInfo, updatedSummaries] = await Promise.all([
        clubPositionService.getUserClubInfo(selectedUser.userId),
        clubPositionService.getAllClubSummaries(),
      ]);
      setSelectedUser(updatedUserInfo);
      setClubSummaries(updatedSummaries);
      
      // Reset selections
      setSelectedClub('');
      setSelectedPosition('');
      setValidation(null);
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Assignment failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  // Remove membership
  const handleRemoveMembership = async (membershipId: number) => {
    if (!selectedUser || !confirm('Remove this membership?')) return;
    
    try {
      await clubPositionService.removeMembership(membershipId);
      
      // Refresh data
      const [updatedUserInfo, updatedSummaries] = await Promise.all([
        clubPositionService.getUserClubInfo(selectedUser.userId),
        clubPositionService.getAllClubSummaries(),
      ]);
      setSelectedUser(updatedUserInfo);
      setClubSummaries(updatedSummaries);
      setMessage({ type: 'success', text: 'Membership removed successfully.' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.response?.data?.message || 'Failed to remove membership.' });
    }
  };

  // Clear selection
  const handleClearSelection = () => {
    setSelectedUser(null);
    setSelectedClub('');
    setSelectedPosition('');
    setValidation(null);
    setMessage(null);
  };

  // Refresh summaries
  const refreshSummaries = useCallback(async () => {
    try {
      const summaries = await clubPositionService.getAllClubSummaries();
      setClubSummaries(summaries);
    } catch (err) {
      console.error('Failed to refresh summaries:', err);
    }
  }, []);

  if (loading) {
    return (
      <div className="container" style={{ padding: '24px' }}>
        <div style={{ marginBottom: '24px' }} className="space-y-2">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-80" />
        </div>
        {/* Search input skeleton */}
        <Skeleton className="h-10 w-full rounded-lg mb-6" />
        {/* Form card */}
        <div style={{ padding: '20px', borderRadius: '8px', border: '1px solid #e5e7eb', background: '#fff' }} className="space-y-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          ))}
          <Skeleton className="h-10 w-32 rounded-lg mt-2" />
        </div>
      </div>
    );
  }

  return (
    <div className="container" style={{ padding: '24px' }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ margin: 0 }}>Assign Club Position</h1>
        <p style={{ color: '#666', marginTop: '8px' }}>
          Assign users to clubs and positions with automatic validation of business rules.
        </p>
      </div>

      {/* Message Alert */}
      {message && (
        <div style={{
          padding: '12px 16px',
          borderRadius: '8px',
          marginBottom: '20px',
          backgroundColor: message.type === 'success' ? '#dcfce7' : message.type === 'error' ? '#fee2e2' : '#fef3c7',
          color: message.type === 'success' ? '#166534' : message.type === 'error' ? '#991b1b' : '#92400e',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <span>{message.text}</span>
          <button
            onClick={() => setMessage(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '18px' }}
          >
            ×
          </button>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
        {/* Left Panel - Assignment Form */}
        <div>
          {/* User Search Section */}
          <div className="card" style={{ padding: '20px', marginBottom: '20px' }}>
            <h3 style={{ margin: '0 0 16px 0' }}>1. Select User</h3>
            
            {!selectedUser ? (
              <div>
                <input
                  type="text"
                  placeholder="Search by name, email, or student ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="form-input"
                  style={{ width: '100%', padding: '10px', marginBottom: '12px' }}
                />
                
                {searching && <p style={{ color: '#666' }}>Searching...</p>}
                
                {searchResults.length > 0 && (
                  <div style={{ maxHeight: '300px', overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
                    {searchResults.map((user) => (
                      <div
                        key={user.userId}
                        onClick={() => handleSelectUser(user)}
                        style={{
                          padding: '12px',
                          borderBottom: '1px solid #e5e7eb',
                          cursor: 'pointer',
                          transition: 'background-color 0.2s',
                        }}
                        onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#f9fafb')}
                        onMouseOut={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                      >
                        <div style={{ fontWeight: 500 }}>{user.fullName}</div>
                        <div style={{ fontSize: '13px', color: '#666' }}>
                          {user.email} {user.studentId && `• ${user.studentId}`}
                        </div>
                        {user.hasHighPosition && (
                          <span style={{
                            display: 'inline-block',
                            marginTop: '4px',
                            padding: '2px 8px',
                            borderRadius: '12px',
                            fontSize: '11px',
                            backgroundColor: '#fef3c7',
                            color: '#92400e',
                          }}>
                            Has high position: {user.highPositionName} in {user.highPositionClub}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div style={{ backgroundColor: '#f0f9ff', padding: '16px', borderRadius: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '16px' }}>{selectedUser.fullName}</div>
                    <div style={{ color: '#666', fontSize: '14px' }}>{selectedUser.email}</div>
                    {selectedUser.studentId && (
                      <div style={{ color: '#666', fontSize: '14px' }}>ID: {selectedUser.studentId}</div>
                    )}
                    {selectedUser.department && (
                      <div style={{ color: '#666', fontSize: '14px' }}>{selectedUser.department}</div>
                    )}
                  </div>
                  <button
                    onClick={handleClearSelection}
                    style={{
                      padding: '4px 12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '6px',
                      background: '#fff',
                      cursor: 'pointer',
                      fontSize: '13px',
                    }}
                  >
                    Change
                  </button>
                </div>
                
                {/* Current memberships */}
                {selectedUser.currentMemberships.length > 0 && (
                  <div style={{ marginTop: '16px' }}>
                    <div style={{ fontSize: '13px', fontWeight: 500, marginBottom: '8px' }}>Current Memberships:</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {selectedUser.currentMemberships.map((m) => (
                        <div
                          key={m.id}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '6px 12px',
                            borderRadius: '16px',
                            backgroundColor: '#fff',
                            border: '1px solid #e5e7eb',
                          }}
                        >
                          <span
                            style={{
                              width: '8px',
                              height: '8px',
                              borderRadius: '50%',
                              backgroundColor: getPositionColor(m.position),
                            }}
                          />
                          <span style={{ fontSize: '13px' }}>
                            {m.positionDisplayName} - {m.clubDisplayName}
                          </span>
                          <button
                            onClick={() => handleRemoveMembership(m.id)}
                            style={{
                              background: 'none',
                              border: 'none',
                              cursor: 'pointer',
                              color: '#ef4444',
                              fontSize: '14px',
                              padding: '0 4px',
                            }}
                            title="Remove membership"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {/* High position warning */}
                {selectedUser.hasHighPosition && (
                  <div style={{
                    marginTop: '12px',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    backgroundColor: '#fef3c7',
                    fontSize: '13px',
                    color: '#92400e',
                  }}>
                    ⚠️ This user already holds a high position ({selectedUser.highPositionName}) in {selectedUser.highPositionClub}. 
                    They can only be assigned as Member in other clubs.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Club Selection */}
          {selectedUser && (
            <div className="card" style={{ padding: '20px', marginBottom: '20px' }}>
              <h3 style={{ margin: '0 0 16px 0' }}>2. Select Club</h3>
              <select
                value={selectedClub}
                onChange={(e) => {
                  setSelectedClub(e.target.value);
                  setSelectedPosition('');
                  setValidation(null);
                }}
                className="form-select"
                style={{ width: '100%', padding: '10px' }}
              >
                <option value="">-- Select a Club --</option>
                {clubs.map((club) => (
                  <option 
                    key={club.clubType} 
                    value={club.clubType}
                    disabled={selectedUser.currentMemberships.some(m => m.clubType === club.clubType)}
                  >
                    {club.displayName}
                    {selectedUser.currentMemberships.some(m => m.clubType === club.clubType) && ' (Already member)'}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Position Selection */}
          {selectedUser && selectedClub && availablePositions && (
            <div className="card" style={{ padding: '20px', marginBottom: '20px' }}>
              <h3 style={{ margin: '0 0 16px 0' }}>3. Select Position</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {availablePositions.positions.map((pos) => {
                  const disabled = pos.isHighPosition && (!pos.isAvailable || selectedUser.hasHighPosition);
                  
                  return (
                    <label
                      key={pos.position}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '12px',
                        borderRadius: '8px',
                        border: selectedPosition === pos.position ? `2px solid ${pos.badgeColor}` : '1px solid #e5e7eb',
                        backgroundColor: disabled ? '#f9fafb' : '#fff',
                        cursor: disabled ? 'not-allowed' : 'pointer',
                        opacity: disabled ? 0.6 : 1,
                      }}
                    >
                      <input
                        type="radio"
                        name="position"
                        value={pos.position}
                        checked={selectedPosition === pos.position}
                        onChange={() => setSelectedPosition(pos.position)}
                        disabled={disabled}
                      />
                      <span
                        style={{
                          width: '12px',
                          height: '12px',
                          borderRadius: '50%',
                          backgroundColor: pos.badgeColor,
                        }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 500 }}>{pos.displayName}</div>
                        {pos.isHighPosition && !pos.isAvailable && (
                          <div style={{ fontSize: '12px', color: '#666' }}>
                            Currently held by: {pos.currentHolderName}
                          </div>
                        )}
                        {pos.isHighPosition && pos.isAvailable && selectedUser.hasHighPosition && (
                          <div style={{ fontSize: '12px', color: '#ef4444' }}>
                            User already has a high position
                          </div>
                        )}
                      </div>
                      {pos.isHighPosition && (
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontSize: '11px',
                          backgroundColor: '#fef3c7',
                          color: '#92400e',
                        }}>
                          High Position
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {/* Validation Result */}
          {validation && (
            <div className="card" style={{
              padding: '16px',
              marginBottom: '20px',
              backgroundColor: validation.isValid ? '#dcfce7' : '#fee2e2',
              border: `1px solid ${validation.isValid ? '#86efac' : '#fca5a5'}`,
            }}>
              <div style={{ fontWeight: 500, marginBottom: '8px', color: validation.isValid ? '#166534' : '#991b1b' }}>
                {validation.isValid ? '✓ Validation Passed' : '✗ Validation Failed'}
              </div>
              {validation.errors.map((error, i) => (
                <div key={i} style={{ color: '#991b1b', fontSize: '14px', marginBottom: '4px' }}>
                  • {error}
                </div>
              ))}
              {validation.warnings.map((warning, i) => (
                <div key={i} style={{ color: '#92400e', fontSize: '14px', marginBottom: '4px' }}>
                  ⚠ {warning}
                </div>
              ))}
            </div>
          )}

          {/* Submit Button */}
          {selectedUser && selectedClub && selectedPosition && (
            <button
              onClick={handleAssign}
              disabled={submitting || validating || (validation !== null && !validation.isValid)}
              style={{
                width: '100%',
                padding: '14px',
                backgroundColor: validation?.isValid ? '#2563eb' : '#9ca3af',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: 500,
                cursor: validation?.isValid ? 'pointer' : 'not-allowed',
              }}
            >
              {submitting ? 'Assigning...' : validating ? 'Validating...' : 'Assign Position'}
            </button>
          )}
        </div>

        {/* Right Panel - Club Summaries */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ margin: 0 }}>Club Position Summary</h3>
            <button
              onClick={refreshSummaries}
              style={{
                padding: '6px 12px',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                background: '#fff',
                cursor: 'pointer',
                fontSize: '13px',
              }}
            >
              ↻ Refresh
            </button>
          </div>

          {clubSummaries.map((summary) => (
            <div key={summary.clubType} className="card" style={{ padding: '20px', marginBottom: '16px' }}>
              <h4 style={{ margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                {summary.clubName}
                <span style={{
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontSize: '12px',
                  backgroundColor: '#e0e7ff',
                  color: '#3730a3',
                }}>
                  {summary.totalMembers} members
                </span>
              </h4>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                {/* President */}
                <PositionCard
                  position="President"
                  holder={summary.president}
                  available={summary.presidentAvailable}
                  color="#ef4444"
                />
                
                {/* Vice President */}
                <PositionCard
                  position="Vice President"
                  holder={summary.vicePresident}
                  available={summary.vicePresidentAvailable}
                  color="#f97316"
                />
                
                {/* Secretary */}
                <PositionCard
                  position="Secretary"
                  holder={summary.secretary}
                  available={summary.secretaryAvailable}
                  color="#3b82f6"
                />
                
                {/* Treasurer */}
                <PositionCard
                  position="Treasurer"
                  holder={summary.treasurer}
                  available={summary.treasurerAvailable}
                  color="#22c55e"
                />
              </div>

              <div style={{
                marginTop: '12px',
                padding: '8px 12px',
                backgroundColor: '#f9fafb',
                borderRadius: '6px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
              }}>
                <span
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    backgroundColor: '#6b7280',
                  }}
                />
                <span style={{ fontSize: '14px' }}>
                  Regular Members: <strong>{summary.regularMemberCount}</strong>
                </span>
              </div>
            </div>
          ))}

          {/* Legend */}
          <div className="card" style={{ padding: '16px' }}>
            <h4 style={{ margin: '0 0 12px 0', fontSize: '14px' }}>Position Colors</h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
              {[
                { name: 'President', color: '#ef4444' },
                { name: 'Vice President', color: '#f97316' },
                { name: 'Secretary', color: '#3b82f6' },
                { name: 'Treasurer', color: '#22c55e' },
                { name: 'Member', color: '#6b7280' },
              ].map((item) => (
                <div key={item.name} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      backgroundColor: item.color,
                    }}
                  />
                  <span style={{ fontSize: '13px' }}>{item.name}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Position Card Component
function PositionCard({
  position,
  holder,
  available,
  color,
}: {
  position: string;
  holder?: { fullName: string; email: string } | null;
  available: boolean;
  color: string;
}) {
  return (
    <div style={{
      padding: '12px',
      borderRadius: '8px',
      border: '1px solid #e5e7eb',
      backgroundColor: available ? '#f9fafb' : '#fff',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
        <span
          style={{
            width: '10px',
            height: '10px',
            borderRadius: '50%',
            backgroundColor: color,
          }}
        />
        <span style={{ fontWeight: 500, fontSize: '14px' }}>{position}</span>
      </div>
      {holder ? (
        <div>
          <div style={{ fontSize: '13px', fontWeight: 500 }}>{holder.fullName}</div>
          <div style={{ fontSize: '12px', color: '#666' }}>{holder.email}</div>
        </div>
      ) : (
        <div style={{ fontSize: '13px', color: '#22c55e', fontStyle: 'italic' }}>
          Available
        </div>
      )}
    </div>
  );
}
