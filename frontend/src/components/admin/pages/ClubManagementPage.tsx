import React, { useState, useEffect, useCallback } from "react";
import {
  Users, Search, Crown, Shield, Award, FileText, UserPlus,
  X, AlertCircle, CheckCircle2, Loader2, RefreshCw,
  Building2, Edit2, UserMinus
} from "lucide-react";
import { cn } from "../../../utils/cn";
import { useToast } from "../../../hooks";
import { clubPositionService } from "../../../services/clubPositionService";
import type {
  ClubSummary,
  PositionHolder,
  HighPositionHolder,
  UserClubInfo,
  AvailablePositions,
  PositionValidationResult,
} from "../../../types/clubManagement";

// Club configuration
const CLUB_CONFIG: Record<string, { label: string; icon: React.ElementType; color: string; bgColor: string }> = {
  MediaClub: { label: "Media Club", icon: FileText, color: "text-purple-600", bgColor: "bg-purple-500/10" },
  SportsClub: { label: "Sports Club", icon: Users, color: "text-green-600", bgColor: "bg-green-500/10" },
  EventManagement: { label: "Event Management", icon: Building2, color: "text-orange-600", bgColor: "bg-orange-500/10" },
};

// Position configuration
const POSITION_CONFIG: Record<string, { icon: React.ElementType; color: string; bgColor: string; borderColor: string }> = {
  President: { icon: Crown, color: "text-amber-600", bgColor: "bg-amber-500/10", borderColor: "border-amber-500/30" },
  VicePresident: { icon: Shield, color: "text-indigo-600", bgColor: "bg-indigo-500/10", borderColor: "border-indigo-500/30" },
  Secretary: { icon: FileText, color: "text-cyan-600", bgColor: "bg-cyan-500/10", borderColor: "border-cyan-500/30" },
  Treasurer: { icon: Award, color: "text-emerald-600", bgColor: "bg-emerald-500/10", borderColor: "border-emerald-500/30" },
  Member: { icon: Users, color: "text-slate-500", bgColor: "bg-slate-500/10", borderColor: "border-slate-500/30" },
};

const HIGH_POSITIONS = ["President", "VicePresident", "Secretary", "Treasurer"];

// Debounce hook
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}

// =====================================
// MAIN COMPONENT
// =====================================
const ClubManagementPage = () => {
  const { toast } = useToast();
  
  // Data state
  const [clubSummaries, setClubSummaries] = useState<ClubSummary[]>([]);
  const [highPositionHolders, setHighPositionHolders] = useState<HighPositionHolder[]>([]);
  const [selectedClub, setSelectedClub] = useState<string>("MediaClub");
  const [clubMembers, setClubMembers] = useState<PositionHolder[]>([]);
  
  // UI state
  const [loading, setLoading] = useState(true);
  const [membersLoading, setMembersLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  
  // Modal state
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [showChangePositionModal, setShowChangePositionModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<PositionHolder | null>(null);

  // Load initial data
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const [summaries, holders] = await Promise.all([
        clubPositionService.getAllClubSummaries(),
        clubPositionService.getAllHighPositionHolders(),
      ]);
      setClubSummaries(summaries);
      setHighPositionHolders(holders);
    } catch (err) {
      console.error("Failed to load data:", err);
      toast({ title: "Error", description: "Failed to load club data", type: "error" });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Load club members
  const loadClubMembers = useCallback(async (clubType: string) => {
    try {
      setMembersLoading(true);
      const members = await clubPositionService.getClubMembers(clubType);
      setClubMembers(members);
    } catch (err) {
      console.error("Failed to load members:", err);
      toast({ title: "Error", description: "Failed to load club members", type: "error" });
    } finally {
      setMembersLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (selectedClub) {
      loadClubMembers(selectedClub);
    }
  }, [selectedClub, loadClubMembers]);

  // Filter members by search
  const filteredMembers = clubMembers.filter((member) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      member.fullName.toLowerCase().includes(query) ||
      member.email.toLowerCase().includes(query) ||
      member.userId.toString().includes(query) ||
      (member.studentId && member.studentId.toLowerCase().includes(query))
    );
  });

  // Get stats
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

  const stats = getTotalStats();
  const currentClubSummary = clubSummaries.find(s => s.clubType === selectedClub);

  // Handle position change
  const handleEditPosition = (member: PositionHolder) => {
    setSelectedMember(member);
    setShowChangePositionModal(true);
  };

  // Handle remove member
  const handleRemoveMember = async (member: PositionHolder) => {
    // Find the membership ID from the member data
    // We need to get the user's club info to find the membership ID
    try {
      const userInfo = await clubPositionService.getUserClubInfo(member.userId);
      const membership = userInfo.currentMemberships.find(m => m.clubType === selectedClub);
      
      if (!membership) {
        toast({ title: "Error", description: "Membership not found", type: "error" });
        return;
      }
      
      if (!confirm(`Are you sure you want to remove ${member.fullName} from ${CLUB_CONFIG[selectedClub]?.label}?`)) return;
      
      await clubPositionService.removeMembership(membership.id);
      toast({ title: "Success", description: "Member removed successfully", type: "success" });
      
      // Reload data
      await Promise.all([loadData(), loadClubMembers(selectedClub)]);
    } catch (err: any) {
      toast({ title: "Error", description: err.response?.data?.message || "Failed to remove member", type: "error" });
    }
  };

  // Handle refresh
  const handleRefresh = async () => {
    await Promise.all([loadData(), loadClubMembers(selectedClub)]);
    toast({ title: "Refreshed", description: "Data updated", type: "success" });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Club Management</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage club memberships and positions across all clubs
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleRefresh}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <button
            onClick={() => setShowAddMemberModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl gradient-primary text-white text-sm font-semibold hover:opacity-90 transition-opacity shadow-md"
          >
            <UserPlus className="w-4 h-4" />
            Add Member
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Total Members"
          value={stats.totalMembers}
          icon={Users}
          color="text-blue-600"
          bgColor="bg-blue-500/10"
        />
        <StatCard
          label="Active Clubs"
          value={clubSummaries.length}
          icon={Building2}
          color="text-green-600"
          bgColor="bg-green-500/10"
        />
        <StatCard
          label="High Positions Filled"
          value={stats.totalHighPositions}
          icon={Crown}
          color="text-amber-600"
          bgColor="bg-amber-500/10"
        />
        <StatCard
          label="Positions Available"
          value={stats.availableHighPositions}
          icon={Shield}
          color="text-purple-600"
          bgColor="bg-purple-500/10"
        />
      </div>

      {/* Club Tabs */}
      <div className="bg-card rounded-2xl border border-border shadow-sm">
        <div className="border-b border-border">
          <div className="flex overflow-x-auto">
            {clubSummaries.map((summary) => {
              const config = CLUB_CONFIG[summary.clubType];
              const Icon = config?.icon || Users;
              const isActive = selectedClub === summary.clubType;
              
              return (
                <button
                  key={summary.clubType}
                  onClick={() => setSelectedClub(summary.clubType)}
                  className={cn(
                    "flex items-center gap-2 px-6 py-4 text-sm font-medium border-b-2 transition-colors whitespace-nowrap",
                    isActive
                      ? "border-primary text-primary bg-primary/5"
                      : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/50"
                  )}
                >
                  <Icon className="w-4 h-4" />
                  {config?.label || summary.clubType}
                  <span className={cn(
                    "ml-1 px-2 py-0.5 text-xs rounded-full",
                    isActive ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"
                  )}>
                    {summary.totalMembers}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Club Content */}
        <div className="p-6">
          {/* Position Cards */}
          {currentClubSummary && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <PositionCard
                position="President"
                holder={currentClubSummary.president}
                available={currentClubSummary.presidentAvailable}
                clubType={selectedClub}
                onEdit={handleEditPosition}
              />
              <PositionCard
                position="VicePresident"
                displayName="Vice President"
                holder={currentClubSummary.vicePresident}
                available={currentClubSummary.vicePresidentAvailable}
                clubType={selectedClub}
                onEdit={handleEditPosition}
              />
              <PositionCard
                position="Secretary"
                holder={currentClubSummary.secretary}
                available={currentClubSummary.secretaryAvailable}
                clubType={selectedClub}
                onEdit={handleEditPosition}
              />
              <PositionCard
                position="Treasurer"
                holder={currentClubSummary.treasurer}
                available={currentClubSummary.treasurerAvailable}
                clubType={selectedClub}
                onEdit={handleEditPosition}
              />
            </div>
          )}

          {/* Search Bar */}
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by name, email, or student ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Members Table */}
          <div className="rounded-xl border border-border overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Member
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Position
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Department
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Joined
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {membersLoading ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-12 text-center">
                        <Loader2 className="w-6 h-6 animate-spin text-primary mx-auto" />
                      </td>
                    </tr>
                  ) : filteredMembers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-12 text-center text-muted-foreground">
                        {searchQuery ? "No members found matching your search" : "No members in this club yet"}
                      </td>
                    </tr>
                  ) : (
                    filteredMembers.map((member) => {
                      const posConfig = POSITION_CONFIG[member.position] || POSITION_CONFIG.Member;
                      const PosIcon = posConfig.icon;
                      
                      return (
                        <tr key={member.userId} className="hover:bg-muted/30 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full gradient-primary flex items-center justify-center text-white text-sm font-semibold">
                                {member.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                              </div>
                              <div>
                                <p className="font-medium text-foreground">{member.fullName}</p>
                                <p className="text-xs text-muted-foreground">{member.email}</p>
                                {member.studentId && (
                                  <p className="text-xs text-muted-foreground">ID: {member.studentId}</p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className={cn(
                              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border",
                              posConfig.bgColor, posConfig.color, posConfig.borderColor
                            )}>
                              <PosIcon className="w-3.5 h-3.5" />
                              {member.positionDisplayName}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">
                            {member.department || "-"}
                          </td>
                          <td className="px-4 py-3 text-sm text-muted-foreground">
                            {new Date(member.joinedAt).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => handleEditPosition(member)}
                                className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                                title="Change Position"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleRemoveMember(member)}
                                className="p-2 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-600 transition-colors"
                                title="Remove Member"
                              >
                                <UserMinus className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Member count */}
          <div className="mt-4 text-sm text-muted-foreground">
            Showing {filteredMembers.length} of {clubMembers.length} members
          </div>
        </div>
      </div>

      {/* High Position Holders Section */}
      <div className="bg-card rounded-2xl border border-border shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-foreground">All High Position Holders</h2>
            <p className="text-sm text-muted-foreground mt-1">
              Users can only hold ONE high position across all clubs
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-muted/50">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Club
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Position
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {highPositionHolders.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-12 text-center text-muted-foreground">
                      No high position holders yet
                    </td>
                  </tr>
                ) : (
                  highPositionHolders.map((holder) => {
                    const posConfig = POSITION_CONFIG[holder.position] || POSITION_CONFIG.Member;
                    const clubConfig = CLUB_CONFIG[holder.clubType];
                    const PosIcon = posConfig.icon;
                    const ClubIcon = clubConfig?.icon || Users;
                    
                    return (
                      <tr key={`${holder.userId}-${holder.clubType}`} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3 font-medium text-foreground">{holder.fullName}</td>
                        <td className="px-4 py-3 text-sm text-muted-foreground">{holder.email}</td>
                        <td className="px-4 py-3">
                          <span className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium",
                            clubConfig?.bgColor, clubConfig?.color
                          )}>
                            <ClubIcon className="w-3.5 h-3.5" />
                            {holder.clubName}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border",
                            posConfig.bgColor, posConfig.color, posConfig.borderColor
                          )}>
                            <PosIcon className="w-3.5 h-3.5" />
                            {holder.positionDisplayName}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Business Rules Info */}
      <div className="bg-blue-50 dark:bg-blue-950/20 rounded-2xl border border-blue-200 dark:border-blue-800 p-6">
        <h3 className="text-lg font-semibold text-blue-700 dark:text-blue-400 mb-3 flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          Business Rules
        </h3>
        <ul className="space-y-2 text-sm text-blue-600 dark:text-blue-300">
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span><strong>One High Position Per User:</strong> A user holding a high position (President, Vice President, Secretary, Treasurer) in one club cannot hold any high position in another club.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span><strong>One Per Club:</strong> Each high position can only be held by ONE person per club.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span><strong>Member Exception:</strong> A user with a high position in one club can still be a regular Member in other clubs.</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span><strong>Multiple Memberships:</strong> Users can be regular Members in multiple clubs simultaneously.</span>
          </li>
        </ul>
      </div>

      {/* Modals */}
      {showAddMemberModal && (
        <AddMemberModal
          clubType={selectedClub}
          onClose={() => setShowAddMemberModal(false)}
          onSuccess={() => {
            setShowAddMemberModal(false);
            Promise.all([loadData(), loadClubMembers(selectedClub)]);
          }}
        />
      )}

      {showChangePositionModal && selectedMember && (
        <ChangePositionModal
          member={selectedMember}
          clubType={selectedClub}
          onClose={() => {
            setShowChangePositionModal(false);
            setSelectedMember(null);
          }}
          onSuccess={() => {
            setShowChangePositionModal(false);
            setSelectedMember(null);
            Promise.all([loadData(), loadClubMembers(selectedClub)]);
          }}
        />
      )}
    </div>
  );
};

// =====================================
// STAT CARD COMPONENT
// =====================================
interface StatCardProps {
  label: string;
  value: number;
  icon: React.ElementType;
  color: string;
  bgColor: string;
}

const StatCard = ({ label, value, icon: Icon, color, bgColor }: StatCardProps) => (
  <div className="bg-card rounded-2xl border border-border p-5 shadow-sm">
    <div className="flex items-center justify-between">
      <div>
        <p className="text-2xl font-bold text-foreground">{value}</p>
        <p className="text-sm text-muted-foreground mt-1">{label}</p>
      </div>
      <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", bgColor)}>
        <Icon className={cn("w-6 h-6", color)} />
      </div>
    </div>
  </div>
);

// =====================================
// POSITION CARD COMPONENT
// =====================================
interface PositionCardProps {
  position: string;
  displayName?: string;
  holder?: PositionHolder;
  available: boolean;
  clubType: string;
  onEdit: (member: PositionHolder) => void;
}

const PositionCard = ({ position, displayName, holder, available, onEdit }: PositionCardProps) => {
  const config = POSITION_CONFIG[position] || POSITION_CONFIG.Member;
  const Icon = config.icon;
  
  return (
    <div className={cn(
      "rounded-xl border p-4 transition-all",
      available ? "border-dashed border-muted-foreground/30" : "border-border",
      config.bgColor
    )}>
      <div className="flex items-center gap-2 mb-3">
        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", config.bgColor)}>
          <Icon className={cn("w-4 h-4", config.color)} />
        </div>
        <span className={cn("font-semibold text-sm", config.color)}>
          {displayName || position}
        </span>
      </div>
      
      {holder ? (
        <div className="space-y-1">
          <p className="font-medium text-foreground text-sm truncate">{holder.fullName}</p>
          <p className="text-xs text-muted-foreground truncate">{holder.email}</p>
          <button
            onClick={() => onEdit(holder)}
            className="mt-2 text-xs text-primary hover:underline flex items-center gap-1"
          >
            <Edit2 className="w-3 h-3" />
            Change
          </button>
        </div>
      ) : (
        <div className="text-center py-2">
          <p className="text-sm text-green-600 font-medium">Available</p>
          <p className="text-xs text-muted-foreground">No holder assigned</p>
        </div>
      )}
    </div>
  );
};

// =====================================
// ADD MEMBER MODAL
// =====================================
interface AddMemberModalProps {
  clubType: string;
  onClose: () => void;
  onSuccess: () => void;
}

const AddMemberModal = ({ clubType, onClose, onSuccess }: AddMemberModalProps) => {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<UserClubInfo[]>([]);
  const [selectedUser, setSelectedUser] = useState<UserClubInfo | null>(null);
  const [selectedPosition, setSelectedPosition] = useState("Member");
  const [availablePositions, setAvailablePositions] = useState<AvailablePositions | null>(null);
  const [validation, setValidation] = useState<PositionValidationResult | null>(null);
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  const debouncedSearch = useDebounce(searchQuery, 300);
  const clubConfig = CLUB_CONFIG[clubType];

  // Load available positions
  useEffect(() => {
    const load = async () => {
      try {
        const data = await clubPositionService.getAvailablePositions(clubType);
        setAvailablePositions(data);
      } catch (err) {
        console.error("Failed to load positions:", err);
      }
    };
    load();
  }, [clubType]);

  // Search users
  useEffect(() => {
    const search = async () => {
      if (!debouncedSearch.trim()) {
        setSearchResults([]);
        return;
      }
      
      try {
        setSearching(true);
        const results = await clubPositionService.searchUsers(debouncedSearch);
        // Filter out users already in this club
        const filtered = results.filter(
          u => !u.currentMemberships.some(m => m.clubType === clubType)
        );
        setSearchResults(filtered);
      } catch (err) {
        console.error("Search failed:", err);
      } finally {
        setSearching(false);
      }
    };
    search();
  }, [debouncedSearch, clubType]);

  // Validate assignment
  useEffect(() => {
    const validate = async () => {
      if (!selectedUser || !selectedPosition) {
        setValidation(null);
        return;
      }
      
      try {
        const result = await clubPositionService.validateAssignment({
          userId: selectedUser.userId,
          clubType,
          position: selectedPosition,
        });
        setValidation(result);
      } catch (err) {
        console.error("Validation failed:", err);
      }
    };
    validate();
  }, [selectedUser, selectedPosition, clubType]);

  const handleSubmit = async (replaceExisting = false) => {
    if (!selectedUser) return;
    
    // If position is taken and we're not replacing, check if we can replace
    if (!replaceExisting && validation?.positionAlreadyTaken && validation?.canReplaceCurrentHolder) {
      // Confirm replacement
      const confirmed = confirm(
        `The ${selectedPosition} position is currently held by ${validation.currentHolderName}.\n\n` +
        `Do you want to replace them? They will be demoted to Member.`
      );
      if (confirmed) {
        handleSubmit(true);
      }
      return;
    }
    
    // If not valid and not replacing taken position, don't proceed
    if (!validation?.isValid && !replaceExisting) return;
    
    try {
      setSubmitting(true);
      await clubPositionService.assignPosition({
        userId: selectedUser.userId,
        clubType,
        position: selectedPosition,
        replaceExisting,
      });
      toast({ title: "Success", description: "Member added successfully", type: "success" });
      onSuccess();
    } catch (err: any) {
      toast({ title: "Error", description: err.response?.data?.message || "Failed to add member", type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-card rounded-2xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", clubConfig?.bgColor)}>
              {clubConfig?.icon && <clubConfig.icon className={cn("w-5 h-5", clubConfig.color)} />}
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Add Member</h2>
              <p className="text-xs text-muted-foreground">{clubConfig?.label}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-muted transition-colors">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 overflow-y-auto max-h-[60vh]">
          {/* Search */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Search User</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by name, email, or student ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>
            
            {/* Search Results */}
            {searchQuery && (
              <div className="mt-2 border border-border rounded-xl max-h-40 overflow-y-auto">
                {searching ? (
                  <div className="p-4 text-center">
                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-primary" />
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className="p-4 text-center text-sm text-muted-foreground">
                    No users found
                  </div>
                ) : (
                  searchResults.map((user) => (
                    <button
                      key={user.userId}
                      onClick={() => {
                        setSelectedUser(user);
                        setSearchQuery("");
                        setSearchResults([]);
                      }}
                      className="w-full px-4 py-3 text-left hover:bg-muted transition-colors border-b border-border last:border-0"
                    >
                      <p className="font-medium text-foreground text-sm">{user.fullName}</p>
                      <p className="text-xs text-muted-foreground">{user.email}</p>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Selected User */}
          {selectedUser && (
            <div className="p-4 bg-muted/50 rounded-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-white font-semibold">
                    {selectedUser.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{selectedUser.fullName}</p>
                    <p className="text-xs text-muted-foreground">{selectedUser.email}</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setSelectedUser(null);
                    setValidation(null);
                  }}
                  className="p-1.5 rounded-lg hover:bg-muted"
                >
                  <X className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>
              
              {selectedUser.hasHighPosition && (
                <div className="mt-3 p-2 bg-amber-500/10 rounded-lg text-xs text-amber-600">
                  <AlertCircle className="w-3.5 h-3.5 inline mr-1" />
                  This user is {selectedUser.highPositionName} in {selectedUser.highPositionClub}
                </div>
              )}
            </div>
          )}

          {/* Position Selection */}
          {selectedUser && availablePositions && (
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Select Position</label>
              <div className="grid grid-cols-2 gap-2">
                {availablePositions.positions.map((pos) => {
                  const config = POSITION_CONFIG[pos.position] || POSITION_CONFIG.Member;
                  const Icon = config.icon;
                  const isDisabled = !pos.isAvailable && pos.position !== "Member";
                  const isSelected = selectedPosition === pos.position;
                  
                  // Don't allow high position if user already has one
                  const blockedByUserHighPosition = 
                    HIGH_POSITIONS.includes(pos.position) && selectedUser.hasHighPosition;
                  
                  return (
                    <button
                      key={pos.position}
                      onClick={() => !isDisabled && !blockedByUserHighPosition && setSelectedPosition(pos.position)}
                      disabled={isDisabled || blockedByUserHighPosition}
                      className={cn(
                        "p-3 rounded-xl border text-left transition-all",
                        isSelected
                          ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                          : isDisabled || blockedByUserHighPosition
                          ? "border-border bg-muted/50 opacity-50 cursor-not-allowed"
                          : "border-border hover:border-primary/50 hover:bg-muted/50"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <Icon className={cn("w-4 h-4", config.color)} />
                        <span className="text-sm font-medium">{pos.displayName}</span>
                      </div>
                      {!pos.isAvailable && pos.currentHolderName && (
                        <p className="text-xs text-muted-foreground mt-1 truncate">
                          Held by: {pos.currentHolderName}
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Validation Result */}
          {validation && (
            <div className={cn(
              "p-4 rounded-xl border",
              validation.isValid
                ? "bg-green-500/10 border-green-500/30"
                : "bg-red-500/10 border-red-500/30"
            )}>
              <div className="flex items-start gap-2">
                {validation.isValid ? (
                  <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                )}
                <div>
                  <p className={cn("font-medium text-sm", validation.isValid ? "text-green-700" : "text-red-700")}>
                    {validation.message}
                  </p>
                  {validation.errors.length > 0 && (
                    <ul className="mt-1 text-xs text-red-600 space-y-1">
                      {validation.errors.map((err, i) => (
                        <li key={i}>• {err}</li>
                      ))}
                    </ul>
                  )}
                  {/* Show replace option if position is taken */}
                  {validation.positionAlreadyTaken && validation.canReplaceCurrentHolder && (
                    <p className="mt-2 text-xs text-amber-600">
                      💡 You can replace the current holder by clicking the button below.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => handleSubmit()}
            disabled={!selectedUser || (!validation?.isValid && !(validation?.positionAlreadyTaken && validation?.canReplaceCurrentHolder)) || submitting}
            className={cn(
              "px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all",
              !selectedUser || (!validation?.isValid && !(validation?.positionAlreadyTaken && validation?.canReplaceCurrentHolder)) || submitting
                ? "bg-muted-foreground/50 cursor-not-allowed"
                : validation?.positionAlreadyTaken && validation?.canReplaceCurrentHolder
                  ? "bg-amber-500 hover:bg-amber-600 shadow-md"
                  : "gradient-primary hover:opacity-90 shadow-md"
            )}
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                Adding...
              </>
            ) : validation?.positionAlreadyTaken && validation?.canReplaceCurrentHolder ? (
              `Replace ${validation.currentHolderName}`
            ) : (
              "Add Member"
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

// =====================================
// CHANGE POSITION MODAL
// =====================================
interface ChangePositionModalProps {
  member: PositionHolder;
  clubType: string;
  onClose: () => void;
  onSuccess: () => void;
}

const ChangePositionModal = ({ member, clubType, onClose, onSuccess }: ChangePositionModalProps) => {
  const { toast } = useToast();
  const [selectedPosition, setSelectedPosition] = useState(member.position);
  const [availablePositions, setAvailablePositions] = useState<AvailablePositions | null>(null);
  const [validation, setValidation] = useState<PositionValidationResult | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [userInfo, setUserInfo] = useState<UserClubInfo | null>(null);
  
  const clubConfig = CLUB_CONFIG[clubType];

  // Load data
  useEffect(() => {
    const load = async () => {
      try {
        const [positions, user] = await Promise.all([
          clubPositionService.getAvailablePositions(clubType),
          clubPositionService.getUserClubInfo(member.userId),
        ]);
        setAvailablePositions(positions);
        setUserInfo(user);
      } catch (err) {
        console.error("Failed to load data:", err);
      }
    };
    load();
  }, [clubType, member.userId]);

  // Validate
  useEffect(() => {
    const validate = async () => {
      if (selectedPosition === member.position) {
        setValidation(null);
        return;
      }
      
      try {
        setIsValidating(true);
        const result = await clubPositionService.validateAssignment({
          userId: member.userId,
          clubType,
          position: selectedPosition,
        });
        setValidation(result);
      } catch (err) {
        console.error("Validation failed:", err);
      } finally {
        setIsValidating(false);
      }
    };
    validate();
  }, [selectedPosition, member, clubType]);

  const handleSubmit = async (replaceExisting = false) => {
    if (selectedPosition === member.position) {
      onClose();
      return;
    }
    
    if (!userInfo) return;
    
    const membership = userInfo.currentMemberships.find(m => m.clubType === clubType);
    if (!membership) {
      toast({ title: "Error", description: "Membership not found", type: "error" });
      return;
    }
    
    // If position is taken and we're not replacing, ask for confirmation
    if (!replaceExisting && validation?.positionAlreadyTaken && validation?.canReplaceCurrentHolder) {
      const confirmed = confirm(
        `The ${selectedPosition} position is currently held by ${validation.currentHolderName}.\n\n` +
        `Do you want to replace them? They will be demoted to Member.`
      );
      if (confirmed) {
        handleSubmit(true);
      }
      return;
    }
    
    // If not valid and not replacing, don't proceed
    if (!validation?.isValid && !replaceExisting) return;
    
    try {
      setSubmitting(true);
      await clubPositionService.updatePosition(membership.id, selectedPosition, replaceExisting);
      toast({ title: "Success", description: "Position updated successfully", type: "success" });
      onSuccess();
    } catch (err: any) {
      toast({ title: "Error", description: err.response?.data?.message || "Failed to update position", type: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  // Check if user has high position in another club
  const hasHighPositionElsewhere = userInfo?.currentMemberships.some(
    m => m.clubType !== clubType && HIGH_POSITIONS.includes(m.position)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-card rounded-2xl shadow-xl w-full max-w-md mx-4">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="font-semibold text-foreground">Change Position</h2>
            <p className="text-xs text-muted-foreground">{clubConfig?.label}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-muted transition-colors">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          {/* Member Info */}
          <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-xl">
            <div className="w-12 h-12 rounded-full gradient-primary flex items-center justify-center text-white font-semibold">
              {member.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
            </div>
            <div>
              <p className="font-medium text-foreground">{member.fullName}</p>
              <p className="text-sm text-muted-foreground">{member.email}</p>
              <p className="text-xs text-muted-foreground">Current: {member.positionDisplayName}</p>
            </div>
          </div>

          {hasHighPositionElsewhere && (
            <div className="p-3 bg-amber-500/10 rounded-xl text-xs text-amber-600 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>This user has a high position in another club. Can only assign Member position.</span>
            </div>
          )}

          {/* Position Selection */}
          {availablePositions && (
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Select New Position</label>
              <div className="space-y-2">
                {availablePositions.positions.map((pos) => {
                  const config = POSITION_CONFIG[pos.position] || POSITION_CONFIG.Member;
                  const Icon = config.icon;
                  const isCurrentPosition = pos.position === member.position;
                  const isDisabled = !pos.isAvailable && !isCurrentPosition && pos.position !== "Member";
                  const isSelected = selectedPosition === pos.position;
                  const blockedByOtherClub = hasHighPositionElsewhere && HIGH_POSITIONS.includes(pos.position);
                  
                  return (
                    <button
                      key={pos.position}
                      onClick={() => !isDisabled && !blockedByOtherClub && setSelectedPosition(pos.position)}
                      disabled={isDisabled || blockedByOtherClub}
                      className={cn(
                        "w-full p-3 rounded-xl border text-left transition-all flex items-center justify-between",
                        isSelected
                          ? "border-primary bg-primary/5 ring-2 ring-primary/20"
                          : isDisabled || blockedByOtherClub
                          ? "border-border bg-muted/50 opacity-50 cursor-not-allowed"
                          : "border-border hover:border-primary/50 hover:bg-muted/50"
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <Icon className={cn("w-4 h-4", config.color)} />
                        <span className="text-sm font-medium">{pos.displayName}</span>
                        {isCurrentPosition && (
                          <span className="text-xs text-muted-foreground">(current)</span>
                        )}
                      </div>
                      {!pos.isAvailable && !isCurrentPosition && pos.currentHolderName && (
                        <span className="text-xs text-muted-foreground">
                          {pos.currentHolderName}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Validation */}
          {isValidating && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              Validating...
            </div>
          )}
          
          {validation && !isValidating && (
            <div className={cn(
              "p-3 rounded-xl text-sm",
              validation.isValid ? "bg-green-500/10 text-green-700" : "bg-red-500/10 text-red-700"
            )}>
              {validation.message}
              {/* Show replace option if position is taken */}
              {validation.positionAlreadyTaken && validation.canReplaceCurrentHolder && (
                <p className="mt-2 text-amber-600">
                  💡 You can replace the current holder by clicking the button below.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-border text-sm font-medium hover:bg-muted transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => handleSubmit()}
            disabled={
              (selectedPosition !== member.position && validation && !validation.isValid && !(validation.positionAlreadyTaken && validation.canReplaceCurrentHolder)) ||
              submitting
            }
            className={cn(
              "px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all",
              submitting
                ? "bg-muted-foreground/50 cursor-not-allowed"
                : validation?.positionAlreadyTaken && validation?.canReplaceCurrentHolder
                  ? "bg-amber-500 hover:bg-amber-600 shadow-md"
                  : "gradient-primary hover:opacity-90 shadow-md"
            )}
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                Updating...
              </>
            ) : selectedPosition === member.position ? (
              "Close"
            ) : validation?.positionAlreadyTaken && validation?.canReplaceCurrentHolder ? (
              `Replace ${validation.currentHolderName}`
            ) : (
              "Update Position"
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ClubManagementPage;
