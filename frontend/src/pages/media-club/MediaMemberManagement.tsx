import { useState, useEffect, useCallback } from "react";
import { Search, UserPlus, CheckCircle2, XCircle, Users, Crown, Shield, Edit3, Trash2, ChevronDown, UserCheck, Loader2, RefreshCw } from "lucide-react";
import { motion } from "framer-motion";
import { mediaMemberService } from "@/services/mediaMemberService";
import type { MediaClubMember, MediaMemberRequest, MediaMemberSummary, MediaUserSearchItem } from "@/types/media";

const positionOptions = ['Member', 'Secretary', 'Treasurer', 'VicePresident', 'President'];

const positionDisplayNames: Record<string, string> = {
  President: 'President',
  VicePresident: 'Vice President',
  Secretary: 'Secretary',
  Treasurer: 'Treasurer',
  Member: 'Member',
};

const getPositionBadgeStyle = (position: string) => {
  switch (position) {
    case 'President': return 'bg-red-100 text-red-700 border border-red-200';
    case 'VicePresident': return 'bg-orange-100 text-orange-700 border border-orange-200';
    case 'Secretary': return 'bg-blue-100 text-blue-700 border border-blue-200';
    case 'Treasurer': return 'bg-green-100 text-green-700 border border-green-200';
    default: return 'bg-gray-100 text-gray-600 border border-gray-200';
  }
};

const getPositionGradient = (position: string) => {
  switch (position) {
    case 'President': return 'from-red-500 to-rose-600';
    case 'VicePresident': return 'from-orange-500 to-amber-600';
    case 'Secretary': return 'from-blue-500 to-indigo-600';
    case 'Treasurer': return 'from-green-500 to-emerald-600';
    default: return 'from-indigo-500 to-purple-600';
  }
};

const fadeIn = {
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4 },
};

const MediaMemberManagement = () => {
  const [members, setMembers] = useState<MediaClubMember[]>([]);
  const [pendingRequests, setPendingRequests] = useState<MediaMemberRequest[]>([]);
  const [summary, setSummary] = useState<MediaMemberSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Add member form
  const [memberQuery, setMemberQuery] = useState('');
  const [searchResults, setSearchResults] = useState<MediaUserSearchItem[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [requestedPosition, setRequestedPosition] = useState('Member');
  const [requestReason, setRequestReason] = useState('');
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Edit/remove
  const [editingMemberId, setEditingMemberId] = useState<number | null>(null);
  const [editPosition, setEditPosition] = useState('');
  const [removingId, setRemovingId] = useState<number | null>(null);

  const selectedUser = searchResults.find(r => r.userId === selectedUserId) || null;
  const leadershipMembers = members.filter(m => m.isLeadership);
  const regularMembers = members.filter(m => !m.isLeadership);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [membersData, requestsData, summaryData] = await Promise.all([
        mediaMemberService.getMembers(),
        mediaMemberService.getPendingMemberRequests(),
        mediaMemberService.getMemberSummary(),
      ]);
      setMembers(membersData);
      setPendingRequests(requestsData);
      setSummary(summaryData);
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to load member data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleSearch = async () => {
    if (!memberQuery.trim()) return;
    setSearching(true);
    try {
      const results = await mediaMemberService.searchUsers(memberQuery);
      setSearchResults(results);
      if (results.length > 0 && !selectedUserId) {
        setSelectedUserId(results[0].userId);
      }
    } catch (error) {
      console.error('Search error:', error);
    } finally {
      setSearching(false);
    }
  };

  const handleSubmit = async () => {
    if (!selectedUserId) return;
    setSubmitting(true);
    try {
      await mediaMemberService.createMemberRequest({
        userId: selectedUserId,
        requestedPosition,
        reason: requestReason,
      });
      setRequestReason('');
      setSelectedUserId(null);
      setSearchResults([]);
      setMemberQuery('');
      fetchAll();
    } catch (error) {
      console.error('Submit error:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (requestId: number, approve: boolean) => {
    try {
      await mediaMemberService.reviewMemberRequest(requestId, approve);
      fetchAll();
    } catch (error) {
      console.error('Review error:', error);
    }
  };

  const handleUpdatePosition = async (membershipId: number) => {
    if (!editPosition) return;
    try {
      await mediaMemberService.updateMemberPosition(membershipId, editPosition);
      setEditingMemberId(null);
      setEditPosition('');
      fetchAll();
    } catch (error) {
      console.error('Update error:', error);
    }
  };

  const handleRemoveMember = async (membershipId: number) => {
    setRemovingId(membershipId);
    try {
      await mediaMemberService.removeMember(membershipId);
      fetchAll();
    } catch (error) {
      console.error('Remove error:', error);
    } finally {
      setRemovingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <p className="text-gray-600">Loading members...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
        <p className="text-red-600 font-medium">{error}</p>
        <button onClick={fetchAll} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors">
          <RefreshCw className="w-4 h-4" /> Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div {...fadeIn} className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">Member Management</h1>
          <p className="text-gray-600 mt-1">Manage Media Club members, positions and join requests.</p>
        </div>
        <button onClick={fetchAll} className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-white shadow-sm border border-gray-200 text-sm font-medium text-gray-700 hover:shadow-md hover:border-indigo-300 transition-all">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </motion.div>

      {/* Summary Stats */}
      {summary && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.08 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Members', value: summary.totalMembers, icon: Users, gradient: 'from-indigo-500 to-purple-600' },
            { label: 'Leadership', value: summary.leadershipCount, icon: Crown, gradient: 'from-amber-500 to-orange-600' },
            { label: 'Regular', value: summary.regularMemberCount, icon: UserCheck, gradient: 'from-blue-500 to-cyan-600' },
            { label: 'Pending', value: summary.pendingRequests, icon: Shield, gradient: 'from-yellow-500 to-amber-600' },
          ].map(({ label, value, icon: Icon, gradient }, i) => (
            <div key={label} className="bg-white rounded-2xl shadow-sm border border-gray-200 p-5 hover:shadow-lg transition-shadow duration-200">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">{label}</p>
                  <h3 className="text-2xl font-bold text-slate-900 mt-1">{value}</h3>
                </div>
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg`}>
                  <Icon className="text-white" size={20} />
                </div>
              </div>
            </div>
          ))}
        </motion.div>
      )}

      {/* Leadership Overview */}
      {summary && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.16 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-200">
          <div className="px-5 py-4 border-b border-gray-200">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <Crown className="text-amber-500" size={20} /> Leadership Board
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">Current Media Club leadership positions</p>
          </div>
          <div className="p-5 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'President', member: summary.president, available: summary.presidentAvailable, position: 'President' },
              { label: 'Vice President', member: summary.vicePresident, available: summary.vicePresidentAvailable, position: 'VicePresident' },
              { label: 'Secretary', member: summary.secretary, available: summary.secretaryAvailable, position: 'Secretary' },
              { label: 'Treasurer', member: summary.treasurer, available: summary.treasurerAvailable, position: 'Treasurer' },
            ].map(({ label, member, position }) => (
              <div key={position} className={`relative rounded-xl border p-4 transition-all duration-200 ${member ? 'border-gray-200 bg-white hover:shadow-md' : 'border-dashed border-gray-300 bg-gray-50'}`}>
                <div className={`absolute top-0 left-0 right-0 h-1 rounded-t-xl ${member ? `bg-gradient-to-r ${getPositionGradient(position)}` : 'bg-gray-200'}`} />
                <span className={`inline-block mb-3 text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded ${getPositionBadgeStyle(position)}`}>
                  {label}
                </span>
                {member ? (
                  <div>
                    <div className="flex items-center gap-2.5">
                      <div className={`w-9 h-9 rounded-full bg-gradient-to-br ${getPositionGradient(position)} flex items-center justify-center text-white text-xs font-bold flex-shrink-0`}>
                        {member.fullName.substring(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-slate-900 truncate">{member.fullName}</p>
                        <p className="text-xs text-gray-500 truncate">{member.email}</p>
                      </div>
                    </div>
                    {member.studentId && <p className="text-xs text-gray-500 mt-2">ID: {member.studentId}</p>}
                  </div>
                ) : (
                  <div className="text-center py-2">
                    <p className="text-sm text-gray-400 italic">Vacant</p>
                    <p className="text-xs text-gray-400 mt-1">Position Available</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Add New Member Request */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.24 }}
        className="bg-white rounded-2xl shadow-sm border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-200">
          <h2 className="font-semibold text-slate-900 flex items-center gap-2">
            <UserPlus className="text-indigo-600" size={20} /> Add New Member
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">Search for users and create membership requests for Media Club</p>
        </div>
        <div className="p-5 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-2">
            <input
              value={memberQuery}
              onChange={(e) => setMemberQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search by name, email, username or student ID..."
              className="h-10 border border-gray-200 rounded-lg px-3 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button onClick={handleSearch} disabled={searching}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50">
              <Search className="h-4 w-4" />
              {searching ? 'Searching...' : 'Search'}
            </button>
          </div>

          {searchResults.length > 0 && (
            <div className="border border-gray-200 rounded-lg divide-y divide-gray-200 bg-white overflow-hidden max-h-60 overflow-y-auto">
              {searchResults.map((result) => (
                <button
                  key={result.userId}
                  onClick={() => setSelectedUserId(result.userId)}
                  className={`w-full text-left px-4 py-3 transition-colors duration-150 ${
                    selectedUserId === result.userId ? 'bg-indigo-50 border-l-4 border-l-indigo-500' : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-slate-900">{result.fullName}</div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {result.email}
                        {result.studentId && ` • ${result.studentId}`}
                        {result.department && ` • ${result.department}`}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {result.alreadyMember && (
                        <span className="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded bg-green-100 text-green-700 border border-green-200">
                          Already Member
                        </span>
                      )}
                      {result.hasPendingRequest && (
                        <span className="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded bg-yellow-100 text-yellow-700 border border-yellow-200">
                          Pending
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium text-slate-900">Selected User</label>
              <div className="h-10 mt-1.5 border border-gray-200 rounded-lg px-3 flex items-center text-sm bg-gray-50">
                {selectedUser ? (
                  <span className="text-slate-900 font-medium">{selectedUser.fullName}</span>
                ) : (
                  <span className="text-gray-400">No user selected</span>
                )}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-900">Position</label>
              <div className="relative mt-1.5">
                <select
                  value={requestedPosition}
                  onChange={(e) => setRequestedPosition(e.target.value)}
                  className="w-full h-10 border border-gray-200 rounded-lg px-3 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 appearance-none"
                >
                  {positionOptions.map((p) => (
                    <option key={p} value={p}>{positionDisplayNames[p] || p}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-900">Reason</label>
              <input
                value={requestReason}
                onChange={(e) => setRequestReason(e.target.value)}
                placeholder="Reason for adding..."
                className="w-full h-10 mt-1.5 border border-gray-200 rounded-lg px-3 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={!selectedUserId || submitting || (selectedUser?.alreadyMember ?? false) || (selectedUser?.hasPendingRequest ?? false)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <UserPlus className="h-4 w-4" />
            {submitting ? 'Creating...' : 'Create Member Request'}
          </button>
        </div>
      </motion.div>

      {/* Pending Requests */}
      {pendingRequests.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.32 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-200">
          <div className="px-5 py-4 border-b border-gray-200">
            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
              <Shield className="text-orange-500" size={20} /> Pending Requests
              <span className="inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded bg-orange-100 text-orange-700 border border-orange-200 ml-2">
                {pendingRequests.length}
              </span>
            </h2>
            <p className="text-sm text-gray-500 mt-0.5">Review and approve membership requests</p>
          </div>
          <div className="p-5">
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {pendingRequests.map((request) => (
                <div key={request.id} className="border border-gray-200 rounded-xl p-4 bg-white hover:shadow-md transition-all duration-200">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                      {request.userName.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-slate-900 text-sm">{request.userName}</div>
                      <div className="text-xs text-gray-500 truncate">{request.userEmail}</div>
                      <div className="mt-2">
                        <span className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded ${getPositionBadgeStyle(request.requestedPosition)}`}>
                          {positionDisplayNames[request.requestedPosition] || request.requestedPosition}
                        </span>
                      </div>
                      {request.reason && (
                        <p className="text-xs text-gray-500 mt-2 bg-gray-50 p-2 rounded line-clamp-2">{request.reason}</p>
                      )}
                      <div className="text-[10px] text-gray-400 mt-2">
                        {new Date(request.requestedAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3">
                    <button onClick={() => handleReview(request.id, true)}
                      className="flex-1 h-8 inline-flex items-center justify-center gap-1 rounded-lg bg-green-600 text-white text-xs font-medium hover:bg-green-700 transition-colors">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Accept
                    </button>
                    <button onClick={() => handleReview(request.id, false)}
                      className="flex-1 h-8 inline-flex items-center justify-center gap-1 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-700 transition-colors">
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      )}

      {/* All Members */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.4 }}
        className="bg-white rounded-2xl shadow-sm border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-200">
          <h2 className="font-semibold text-slate-900 flex items-center gap-2">
            <Users className="text-blue-600" size={20} /> All Members
            <span className="inline-flex items-center text-xs font-semibold px-2 py-0.5 rounded bg-gray-100 text-gray-600 border border-gray-200 ml-2">
              {members.length}
            </span>
          </h2>
          <p className="text-sm text-gray-500 mt-0.5">Manage Media Club members and their positions</p>
        </div>
        <div className="p-5">
          {members.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-14 h-14 rounded-2xl bg-gray-100 flex items-center justify-center mx-auto mb-4">
                <Users className="text-gray-400" size={28} />
              </div>
              <p className="text-gray-500 font-medium">No members yet</p>
              <p className="text-xs text-gray-400 mt-1">Use the form above to add members</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Leadership Members */}
              {leadershipMembers.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Crown size={14} className="text-amber-500" />
                    Leadership ({leadershipMembers.length})
                  </h4>
                  <div className="space-y-2">
                    {leadershipMembers.map((member) => (
                      <MemberRow
                        key={member.membershipId}
                        member={member}
                        editingMemberId={editingMemberId}
                        editPosition={editPosition}
                        removingId={removingId}
                        onStartEdit={(id, pos) => { setEditingMemberId(id); setEditPosition(pos); }}
                        onCancelEdit={() => { setEditingMemberId(null); setEditPosition(''); }}
                        onEditPositionChange={setEditPosition}
                        onSavePosition={handleUpdatePosition}
                        onRemove={handleRemoveMember}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Regular Members */}
              {regularMembers.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <Users size={14} className="text-blue-500" />
                    Regular Members ({regularMembers.length})
                  </h4>
                  <div className="space-y-2">
                    {regularMembers.map((member) => (
                      <MemberRow
                        key={member.membershipId}
                        member={member}
                        editingMemberId={editingMemberId}
                        editPosition={editPosition}
                        removingId={removingId}
                        onStartEdit={(id, pos) => { setEditingMemberId(id); setEditPosition(pos); }}
                        onCancelEdit={() => { setEditingMemberId(null); setEditPosition(''); }}
                        onEditPositionChange={setEditPosition}
                        onSavePosition={handleUpdatePosition}
                        onRemove={handleRemoveMember}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

// Extracted member row component
interface MemberRowProps {
  member: MediaClubMember;
  editingMemberId: number | null;
  editPosition: string;
  removingId: number | null;
  onStartEdit: (id: number, position: string) => void;
  onCancelEdit: () => void;
  onEditPositionChange: (position: string) => void;
  onSavePosition: (membershipId: number) => void;
  onRemove: (membershipId: number) => void;
}

const MemberRow = ({
  member,
  editingMemberId,
  editPosition,
  removingId,
  onStartEdit,
  onCancelEdit,
  onEditPositionChange,
  onSavePosition,
  onRemove,
}: MemberRowProps) => {
  const isEditing = editingMemberId === member.membershipId;
  const isRemoving = removingId === member.membershipId;

  return (
    <div className={`border rounded-xl p-4 bg-white transition-all duration-200 ${
      isEditing ? 'ring-2 ring-indigo-500 shadow-md border-indigo-200' : 'border-gray-200 hover:shadow-sm'
    }`}>
      <div className="flex items-center gap-4">
        {/* Avatar */}
        <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${getPositionGradient(member.position)} flex items-center justify-center text-white text-sm font-bold flex-shrink-0`}>
          {member.fullName.substring(0, 2).toUpperCase()}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm text-slate-900">{member.fullName}</span>
            <span className={`inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded ${getPositionBadgeStyle(member.position)}`}>
              {member.positionDisplayName}
            </span>
          </div>
          <div className="text-xs text-gray-500 mt-0.5">
            {member.email}
            {member.studentId && <span className="ml-2">• {member.studentId}</span>}
            {member.department && <span className="ml-2">• {member.department}</span>}
          </div>
          <div className="text-[10px] text-gray-400 mt-1">
            Joined {new Date(member.joinedAt).toLocaleDateString()}
            {member.positionUpdatedAt && (
              <span className="ml-2">• Position updated {new Date(member.positionUpdatedAt).toLocaleDateString()}</span>
            )}
          </div>
        </div>

        {/* Actions */}
        {!isEditing ? (
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              onClick={() => onStartEdit(member.membershipId, member.position)}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
              title="Edit Position"
            >
              <Edit3 size={15} />
            </button>
            <button
              onClick={() => {
                if (confirm(`Remove ${member.fullName} from Media Club?`)) {
                  onRemove(member.membershipId);
                }
              }}
              disabled={isRemoving}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors disabled:opacity-50"
              title="Remove Member"
            >
              <Trash2 size={15} />
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="relative">
              <select
                value={editPosition}
                onChange={(e) => onEditPositionChange(e.target.value)}
                className="h-8 border border-gray-200 rounded-lg px-2 pr-7 bg-white text-slate-900 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 appearance-none"
              >
                {positionOptions.map((p) => (
                  <option key={p} value={p}>{positionDisplayNames[p] || p}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-gray-400 pointer-events-none" />
            </div>
            <button
              onClick={() => onSavePosition(member.membershipId)}
              disabled={editPosition === member.position}
              className="h-8 px-3 rounded-lg bg-indigo-600 text-white text-xs font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              Save
            </button>
            <button onClick={onCancelEdit}
              className="h-8 px-3 rounded-lg text-gray-600 text-xs font-medium hover:bg-gray-100 transition-colors">
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MediaMemberManagement;
