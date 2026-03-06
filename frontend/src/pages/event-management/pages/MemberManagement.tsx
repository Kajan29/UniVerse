import { useState } from "react";
import { Search, UserPlus, CheckCircle2, XCircle, Users, Crown, Shield, Edit3, Trash2, ChevronDown, UserCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "../../../utils/cn";
import type { EventClubMember, EventMemberRequest, EventMemberSummary, EventUserSearchItem } from "../../../types/eventManagement";

interface MemberManagementProps {
  members: EventClubMember[];
  pendingRequests: EventMemberRequest[];
  summary: EventMemberSummary | null;
  onSearch: (query: string) => Promise<EventUserSearchItem[]>;
  onCreateRequest: (data: { userId: number; requestedPosition: string; reason: string }) => Promise<void>;
  onReviewRequest: (requestId: number, approve: boolean) => Promise<void>;
  onUpdatePosition: (membershipId: number, position: string) => Promise<void>;
  onRemoveMember: (membershipId: number) => Promise<void>;
}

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
    case 'President': return 'bg-red-100 text-red-700 border-red-200';
    case 'VicePresident': return 'bg-orange-100 text-orange-700 border-orange-200';
    case 'Secretary': return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'Treasurer': return 'bg-green-100 text-green-700 border-green-200';
    default: return 'bg-gray-100 text-gray-600 border-gray-200';
  }
};

const getPositionGradient = (position: string) => {
  switch (position) {
    case 'President': return 'from-red-500 to-rose-600';
    case 'VicePresident': return 'from-orange-500 to-amber-600';
    case 'Secretary': return 'from-blue-500 to-indigo-600';
    case 'Treasurer': return 'from-green-500 to-emerald-600';
    default: return 'from-gray-400 to-gray-500';
  }
};

export const MemberManagement = ({ 
  members, 
  pendingRequests,
  summary,
  onSearch, 
  onCreateRequest, 
  onReviewRequest,
  onUpdatePosition,
  onRemoveMember,
}: MemberManagementProps) => {
  const [memberQuery, setMemberQuery] = useState('');
  const [searchResults, setSearchResults] = useState<EventUserSearchItem[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [requestedPosition, setRequestedPosition] = useState('Member');
  const [requestReason, setRequestReason] = useState('');
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingMemberId, setEditingMemberId] = useState<number | null>(null);
  const [editPosition, setEditPosition] = useState('');
  const [removingId, setRemovingId] = useState<number | null>(null);

  const selectedUser = searchResults.find(r => r.userId === selectedUserId) || null;

  const leadershipMembers = members.filter(m => m.isLeadership);
  const regularMembers = members.filter(m => !m.isLeadership);

  const handleSearch = async () => {
    if (!memberQuery.trim()) return;
    setSearching(true);
    try {
      const results = await onSearch(memberQuery);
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
      await onCreateRequest({
        userId: selectedUserId,
        requestedPosition,
        reason: requestReason,
      });
      setRequestReason('');
      setSelectedUserId(null);
      setSearchResults([]);
      setMemberQuery('');
    } catch (error) {
      console.error('Submit error:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdatePosition = async (membershipId: number) => {
    if (!editPosition) return;
    try {
      await onUpdatePosition(membershipId, editPosition);
      setEditingMemberId(null);
      setEditPosition('');
    } catch (error) {
      console.error('Update error:', error);
    }
  };

  const handleRemoveMember = async (membershipId: number) => {
    setRemovingId(membershipId);
    try {
      await onRemoveMember(membershipId);
    } catch (error) {
      console.error('Remove error:', error);
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary Stats */}
      {summary && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Card className="hover:shadow-lg transition-shadow duration-200">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Total Members</p>
                  <h3 className="text-2xl font-bold text-foreground mt-1">{summary.totalMembers}</h3>
                </div>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg">
                  <Users className="text-white" size={20} />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="hover:shadow-lg transition-shadow duration-200">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Leadership</p>
                  <h3 className="text-2xl font-bold text-foreground mt-1">{summary.leadershipCount}</h3>
                </div>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center shadow-lg">
                  <Crown className="text-white" size={20} />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="hover:shadow-lg transition-shadow duration-200">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Regular</p>
                  <h3 className="text-2xl font-bold text-foreground mt-1">{summary.regularMemberCount}</h3>
                </div>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center shadow-lg">
                  <UserCheck className="text-white" size={20} />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="hover:shadow-lg transition-shadow duration-200">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Pending</p>
                  <h3 className="text-2xl font-bold text-foreground mt-1">{summary.pendingRequests}</h3>
                </div>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-500 to-amber-600 flex items-center justify-center shadow-lg">
                  <Shield className="text-white" size={20} />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Leadership Overview */}
      {summary && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Crown className="text-amber-500" size={20} />
              Leadership Board
            </CardTitle>
            <CardDescription>Current Event Management leadership positions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'President', member: summary.president, available: summary.presidentAvailable, position: 'President' },
                { label: 'Vice President', member: summary.vicePresident, available: summary.vicePresidentAvailable, position: 'VicePresident' },
                { label: 'Secretary', member: summary.secretary, available: summary.secretaryAvailable, position: 'Secretary' },
                { label: 'Treasurer', member: summary.treasurer, available: summary.treasurerAvailable, position: 'Treasurer' },
              ].map(({ label, member, available, position }) => (
                <div
                  key={position}
                  className={cn(
                    "relative rounded-xl border p-4 transition-all duration-200",
                    member 
                      ? "border-border bg-card hover:shadow-md" 
                      : "border-dashed border-muted-foreground/30 bg-muted/30"
                  )}
                >
                  <div className={cn(
                    "absolute top-0 left-0 right-0 h-1 rounded-t-xl",
                    member ? `bg-gradient-to-r ${getPositionGradient(position)}` : "bg-muted-foreground/20"
                  )} />
                  <Badge className={cn("mb-3 text-[10px] uppercase tracking-wider font-semibold", getPositionBadgeStyle(position))}>
                    {label}
                  </Badge>
                  {member ? (
                    <div>
                      <div className="flex items-center gap-2.5">
                        <div className={cn("w-9 h-9 rounded-full bg-gradient-to-br flex items-center justify-center text-white text-xs font-bold flex-shrink-0", getPositionGradient(position))}>
                          {member.fullName.substring(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-foreground truncate">{member.fullName}</p>
                          <p className="text-xs text-muted-foreground truncate">{member.email}</p>
                        </div>
                      </div>
                      {member.studentId && (
                        <p className="text-xs text-muted-foreground mt-2">ID: {member.studentId}</p>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-2">
                      <p className="text-sm text-muted-foreground italic">Vacant</p>
                      <p className="text-xs text-muted-foreground mt-1">Position Available</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Add New Member Request */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="text-violet-600" size={20} />
            Add New Member
          </CardTitle>
          <CardDescription>
            Search for users and create membership requests for Event Management
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-2">
            <input
              value={memberQuery}
              onChange={(e) => setMemberQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Search by name, email, username or student ID..."
              className="h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
            <Button onClick={handleSearch} disabled={searching}>
              <Search className="h-4 w-4 mr-2" /> 
              {searching ? 'Searching...' : 'Search'}
            </Button>
          </div>

          {searchResults.length > 0 && (
            <div className="border border-border rounded-lg divide-y divide-border bg-card overflow-hidden max-h-60 overflow-y-auto">
              {searchResults.map((result) => (
                <button
                  key={result.userId}
                  onClick={() => setSelectedUserId(result.userId)}
                  className={cn(
                    'w-full text-left px-4 py-3 transition-colors duration-150',
                    selectedUserId === result.userId 
                      ? 'bg-violet-50 dark:bg-violet-950/30 border-l-4 border-l-violet-500' 
                      : 'hover:bg-muted'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium text-foreground">{result.fullName}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {result.email}
                        {result.studentId && ` • ${result.studentId}`}
                        {result.department && ` • ${result.department}`}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      {result.alreadyMember && (
                        <Badge variant="secondary" className="bg-green-100 text-green-700 border-green-200 text-[10px]">
                          Already Member
                        </Badge>
                      )}
                      {result.hasPendingRequest && (
                        <Badge variant="secondary" className="bg-yellow-100 text-yellow-700 border-yellow-200 text-[10px]">
                          Pending
                        </Badge>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground">Selected User</label>
              <div className="h-10 mt-1.5 border border-border rounded-lg px-3 flex items-center text-sm bg-muted">
                {selectedUser ? (
                  <span className="text-foreground font-medium">{selectedUser.fullName}</span>
                ) : (
                  <span className="text-muted-foreground">No user selected</span>
                )}
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Position</label>
              <div className="relative mt-1.5">
                <select
                  value={requestedPosition}
                  onChange={(e) => setRequestedPosition(e.target.value)}
                  className="w-full h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500 appearance-none"
                >
                  {positionOptions.map((p) => (
                    <option key={p} value={p}>{positionDisplayNames[p] || p}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Reason</label>
              <input
                value={requestReason}
                onChange={(e) => setRequestReason(e.target.value)}
                placeholder="Reason for adding..."
                className="w-full h-10 mt-1.5 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          </div>

          <Button 
            onClick={handleSubmit} 
            disabled={!selectedUserId || submitting || (selectedUser?.alreadyMember ?? false) || (selectedUser?.hasPendingRequest ?? false)}
            className="w-full sm:w-auto"
          >
            <UserPlus className="h-4 w-4 mr-2" /> 
            {submitting ? 'Creating...' : 'Create Member Request'}
          </Button>
        </CardContent>
      </Card>

      {/* Pending Requests */}
      {pendingRequests.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="text-orange-500" size={20} />
              Pending Requests
              <Badge variant="secondary" className="bg-orange-100 text-orange-700 border-orange-200 ml-2">
                {pendingRequests.length}
              </Badge>
            </CardTitle>
            <CardDescription>Review and approve membership requests</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {pendingRequests.map((request) => (
                <div 
                  key={request.id} 
                  className="border border-border rounded-xl p-4 bg-card hover:shadow-md transition-all duration-200"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                      {request.userName.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-foreground text-sm">{request.userName}</div>
                      <div className="text-xs text-muted-foreground truncate">{request.userEmail}</div>
                      <div className="mt-2">
                        <Badge className={cn("text-[10px]", getPositionBadgeStyle(request.requestedPosition))}>
                          {positionDisplayNames[request.requestedPosition] || request.requestedPosition}
                        </Badge>
                      </div>
                      {request.reason && (
                        <p className="text-xs text-muted-foreground mt-2 bg-muted p-2 rounded line-clamp-2">
                          {request.reason}
                        </p>
                      )}
                      <div className="text-[10px] text-muted-foreground mt-2">
                        {new Date(request.requestedAt).toLocaleString()}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3">
                    <Button 
                      size="sm" 
                      onClick={() => onReviewRequest(request.id, true)}
                      className="flex-1 h-8 text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Accept
                    </Button>
                    <Button 
                      size="sm" 
                      variant="destructive" 
                      onClick={() => onReviewRequest(request.id, false)}
                      className="flex-1 h-8 text-xs"
                    >
                      <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* All Members Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="text-blue-600" size={20} />
            All Members
            <Badge variant="secondary" className="ml-2">{members.length}</Badge>
          </CardTitle>
          <CardDescription>Manage Event Management team members and their positions</CardDescription>
        </CardHeader>
        <CardContent>
          {members.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                <Users className="text-muted-foreground" size={28} />
              </div>
              <p className="text-muted-foreground font-medium">No members yet</p>
              <p className="text-xs text-muted-foreground mt-1">Use the form above to add members</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Leadership Members */}
              {leadershipMembers.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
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
                  <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 flex items-center gap-2">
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
        </CardContent>
      </Card>
    </div>
  );
};

// Extracted member row component
interface MemberRowProps {
  member: EventClubMember;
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
    <div className={cn(
      "border border-border rounded-xl p-4 bg-card transition-all duration-200",
      isEditing ? "ring-2 ring-violet-500 shadow-md" : "hover:shadow-sm"
    )}>
      <div className="flex items-center gap-4">
        {/* Avatar */}
        <div className={cn(
          "w-10 h-10 rounded-full bg-gradient-to-br flex items-center justify-center text-white text-sm font-bold flex-shrink-0",
          getPositionGradient(member.position)
        )}>
          {member.fullName.substring(0, 2).toUpperCase()}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-sm text-foreground">{member.fullName}</span>
            <Badge className={cn("text-[10px]", getPositionBadgeStyle(member.position))}>
              {member.positionDisplayName}
            </Badge>
          </div>
          <div className="text-xs text-muted-foreground mt-0.5">
            {member.email}
            {member.studentId && <span className="ml-2">• {member.studentId}</span>}
            {member.department && <span className="ml-2">• {member.department}</span>}
          </div>
          <div className="text-[10px] text-muted-foreground mt-1">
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
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors"
              title="Edit Position"
            >
              <Edit3 size={15} />
            </button>
            <button
              onClick={() => {
                if (confirm(`Remove ${member.fullName} from Event Management?`)) {
                  onRemove(member.membershipId);
                }
              }}
              disabled={isRemoving}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors disabled:opacity-50"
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
                className="h-8 border border-border rounded-lg px-2 pr-7 bg-background text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-violet-500 appearance-none"
              >
                {positionOptions.map((p) => (
                  <option key={p} value={p}>{positionDisplayNames[p] || p}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground pointer-events-none" />
            </div>
            <Button
              size="sm"
              onClick={() => onSavePosition(member.membershipId)}
              className="h-8 px-3 text-xs"
              disabled={editPosition === member.position}
            >
              Save
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={onCancelEdit}
              className="h-8 px-3 text-xs"
            >
              Cancel
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};
