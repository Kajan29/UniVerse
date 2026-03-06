import { useState } from "react";
import { Search, UserPlus, CheckCircle2, XCircle, Users } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "../../../utils/cn";
import type { EventClubMember, EventMemberRequest, EventUserSearchItem } from "../../../types/eventManagement";

interface MemberManagementProps {
  members: EventClubMember[];
  pendingRequests: EventMemberRequest[];
  onSearch: (query: string) => Promise<EventUserSearchItem[]>;
  onCreateRequest: (data: { userId: number; requestedPosition: string; reason: string }) => Promise<void>;
  onReviewRequest: (requestId: number, approve: boolean) => Promise<void>;
}

const positionOptions = ['Member', 'Secretary', 'Treasurer', 'VicePresident', 'President'];

export const MemberManagement = ({ 
  members, 
  pendingRequests, 
  onSearch, 
  onCreateRequest, 
  onReviewRequest 
}: MemberManagementProps) => {
  const [memberQuery, setMemberQuery] = useState('');
  const [searchResults, setSearchResults] = useState<EventUserSearchItem[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [requestedPosition, setRequestedPosition] = useState('Member');
  const [requestReason, setRequestReason] = useState('');
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const selectedUser = searchResults.find(r => r.userId === selectedUserId) || null;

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
      
      // Reset form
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

  return (
    <div className="space-y-6">
      {/* Add New Member Request Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="text-violet-600" size={20} />
            Add New Member Request
          </CardTitle>
          <CardDescription>
            Search for users and create membership requests for Event Management club
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search Bar */}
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

          {/* Search Results */}
          {searchResults.length > 0 && (
            <div className="border border-border rounded-lg divide-y divide-border bg-card overflow-hidden">
              {searchResults.map((result) => (
                <button
                  key={result.userId}
                  onClick={() => setSelectedUserId(result.userId)}
                  className={cn(
                    'w-full text-left px-4 py-3 transition-colors duration-150',
                    selectedUserId === result.userId 
                      ? 'bg-violet-50 border-l-4 border-l-violet-500' 
                      : 'hover:bg-muted'
                  )}
                >
                  <div className="font-medium text-foreground">{result.fullName}</div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {result.email} {result.department && `• ${result.department}`}
                  </div>
                  <div className="flex gap-2 mt-2">
                    {result.alreadyMember && (
                      <Badge variant="secondary" className="bg-green-100 text-green-700 border-green-200">
                        Already Member
                      </Badge>
                    )}
                    {result.hasPendingRequest && (
                      <Badge variant="secondary" className="bg-yellow-100 text-yellow-700 border-yellow-200">
                        Pending Request
                      </Badge>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Position and User Selection */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground">Requested Position</label>
              <select
                value={requestedPosition}
                onChange={(e) => setRequestedPosition(e.target.value)}
                className="w-full mt-1.5 h-10 border border-border rounded-lg px-3 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
              >
                {positionOptions.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Selected User</label>
              <div className="h-10 mt-1.5 border border-border rounded-lg px-3 flex items-center text-sm text-muted-foreground bg-muted">
                {selectedUser ? selectedUser.fullName : 'No user selected'}
              </div>
            </div>
          </div>

          {/* Reason Textarea */}
          <div>
            <label className="text-sm font-medium text-foreground">Reason for Adding</label>
            <textarea
              value={requestReason}
              onChange={(e) => setRequestReason(e.target.value)}
              rows={3}
              placeholder="Enter the reason for adding this member to Event Management..."
              className="w-full mt-1.5 border border-border rounded-lg px-3 py-2 bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          {/* Submit Button */}
          <Button 
            onClick={handleSubmit} 
            disabled={!selectedUserId || submitting}
            className="w-full sm:w-auto"
          >
            <UserPlus className="h-4 w-4 mr-2" /> 
            {submitting ? 'Creating...' : 'Create Member Request'}
          </Button>
        </CardContent>
      </Card>

      {/* Pending Requests and Current Members Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Pending Requests */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="text-orange-600" size={20} />
              Pending Requests
            </CardTitle>
            <CardDescription>Review and approve membership requests</CardDescription>
          </CardHeader>
          <CardContent>
            {pendingRequests.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mx-auto mb-3">
                  <Users className="text-muted-foreground" size={24} />
                </div>
                <p className="text-sm text-muted-foreground">No pending requests</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingRequests.map((request) => (
                  <div 
                    key={request.id} 
                    className="border border-border rounded-lg p-4 bg-card hover:shadow-md transition-shadow duration-200"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                        {request.userName.substring(0, 2).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-foreground">{request.userName}</div>
                        <div className="text-sm text-muted-foreground truncate">{request.userEmail}</div>
                        <div className="text-sm mt-1.5">
                          Requested as <Badge variant="secondary" className="ml-1">{request.requestedPosition}</Badge>
                        </div>
                        {request.reason && (
                          <p className="text-sm text-muted-foreground mt-2 bg-muted p-2 rounded">
                            {request.reason}
                          </p>
                        )}
                        <div className="text-xs text-muted-foreground mt-2">
                          {new Date(request.requestedAt).toLocaleString()}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2 mt-4">
                      <Button 
                        size="sm" 
                        onClick={() => onReviewRequest(request.id, true)}
                        className="flex-1"
                      >
                        <CheckCircle2 className="h-4 w-4 mr-1" /> Accept
                      </Button>
                      <Button 
                        size="sm" 
                        variant="destructive" 
                        onClick={() => onReviewRequest(request.id, false)}
                        className="flex-1"
                      >
                        <XCircle className="h-4 w-4 mr-1" /> Reject
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Current Members */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="text-blue-600" size={20} />
              Current Members
            </CardTitle>
            <CardDescription>Active Event Management team members</CardDescription>
          </CardHeader>
          <CardContent>
            {members.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mx-auto mb-3">
                  <Users className="text-muted-foreground" size={24} />
                </div>
                <p className="text-sm text-muted-foreground">No members yet</p>
              </div>
            ) : (
              <div className="space-y-2">
                {members.map((member) => (
                  <div 
                    key={member.membershipId} 
                    className="border border-border rounded-lg p-3 flex items-center justify-between bg-card hover:shadow-sm transition-shadow duration-150"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center text-white text-sm font-bold">
                        {member.fullName.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-medium text-foreground">{member.fullName}</div>
                        <div className="text-xs text-muted-foreground">{member.email}</div>
                      </div>
                    </div>
                    <Badge variant="secondary" className="bg-blue-100 text-blue-700 border-blue-200">
                      {member.positionDisplayName}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
