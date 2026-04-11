import React, { useState, useEffect, useCallback } from "react";
import {
  Users, Search, Crown, Shield, Award, FileText, UserPlus,
  X, AlertCircle, CheckCircle2, Loader2, RefreshCw,
  Building2, Edit2, UserMinus, AlertTriangle
} from "lucide-react";
import { cn } from "../../../utils/cn";
import { useToast } from "../../../hooks";
import { Skeleton } from "../../ui/skeleton";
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

const POSITION_RANK: Record<string, number> = {
  President: 0,
  VicePresident: 1,
  Secretary: 2,
  Treasurer: 3,
  Member: 4,
};

const getPositionRank = (position?: string) => {
  if (!position) return POSITION_RANK.Member;
  return POSITION_RANK[position] ?? POSITION_RANK.Member;
};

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
// CUSTOM ALERT MODAL COMPONENT
// =====================================
interface AlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: "success" | "warning" | "error" | "confirm";
  title: string;
  message: string;
  details?: string[];
  onConfirm?: () => void;
  confirmText?: string;
  cancelText?: string;
}

const AlertModal = ({ 
  isOpen, 
  onClose, 
  type, 
  title, 
  message, 
  details, 
  onConfirm, 
  confirmText = "Confirm",
  cancelText = "Cancel"
}: AlertModalProps) => {
  if (!isOpen) return null;

  const icons = {
    success: CheckCircle2,
    warning: AlertTriangle,
    error: AlertCircle,
    confirm: AlertTriangle,
  };

  const colors = {
    success: {
      iconBg: "bg-green-500/10",
      iconColor: "text-green-600",
      buttonBg: "bg-green-600 hover:bg-green-700",
    },
    warning: {
      iconBg: "bg-amber-500/10",
      iconColor: "text-amber-600",
      buttonBg: "bg-amber-600 hover:bg-amber-700",
    },
    error: {
      iconBg: "bg-red-500/10",
      iconColor: "text-red-600",
      buttonBg: "bg-red-600 hover:bg-red-700",
    },
    confirm: {
      iconBg: "bg-amber-500/10",
      iconColor: "text-amber-600",
      buttonBg: "gradient-primary hover:opacity-90",
    },
  };

  const Icon = icons[type];
  const colorConfig = colors[type];

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={type !== "confirm" ? onClose : undefined} />
      <div className="relative bg-card rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header with Icon */}
        <div className="flex flex-col items-center pt-8 pb-4 px-6">
          <div className={cn("w-16 h-16 rounded-full flex items-center justify-center mb-4", colorConfig.iconBg)}>
            <Icon className={cn("w-8 h-8", colorConfig.iconColor)} />
          </div>
          <h2 className="text-xl font-bold text-foreground text-center">{title}</h2>
        </div>

        {/* Content */}
        <div className="px-6 pb-6">
          <p className="text-center text-muted-foreground mb-4">{message}</p>
          
          {details && details.length > 0 && (
            <div className="bg-muted/50 rounded-xl p-4 space-y-2">
              {details.map((detail, index) => (
                <div key={index} className="flex items-start gap-2 text-sm">
                  <span className="text-primary mt-0.5">•</span>
                  <span className="text-foreground">{detail}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Buttons */}
        <div className="flex gap-3 px-6 pb-6">
          {type === "confirm" ? (
            <>
              <button
                onClick={onClose}
                className="flex-1 px-4 py-3 rounded-xl border border-border text-sm font-semibold text-foreground hover:bg-muted transition-colors"
              >
                {cancelText}
              </button>
              <button
                onClick={() => {
                  onConfirm?.();
                  onClose();
                }}
                className={cn("flex-1 px-4 py-3 rounded-xl text-sm font-semibold text-white transition-all shadow-md", colorConfig.buttonBg)}
              >
                {confirmText}
              </button>
            </>
          ) : (
            <button
              onClick={onClose}
              className={cn("w-full px-4 py-3 rounded-xl text-sm font-semibold text-white transition-all shadow-md", colorConfig.buttonBg)}
            >
              OK
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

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
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;
  
  // Modal state
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [showChangePositionModal, setShowChangePositionModal] = useState(false);
  const [showChangePositionHolderModal, setShowChangePositionHolderModal] = useState(false);
  const [selectedMember, setSelectedMember] = useState<PositionHolder | null>(null);
  const [selectedPosition, setSelectedPosition] = useState<{ position: string; holder?: PositionHolder } | null>(null);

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
      console.log("Loading members for club:", clubType);
      const members = await clubPositionService.getClubMembers(clubType);
      console.log("Loaded members:", members?.length, members);
      // Filter out any null values that might come from API
      const validMembers = Array.isArray(members) ? members.filter(m => m !== null && m !== undefined) : [];
      setClubMembers(validMembers);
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

  // Member table should only show regular members, not leadership positions.
  const regularMembers = clubMembers.filter((member) => !HIGH_POSITIONS.includes(member.position));

  // Filter visible regular members by search
  const filteredMembers = regularMembers.filter((member) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      member.fullName.toLowerCase().includes(query) ||
      member.email.toLowerCase().includes(query) ||
      member.userId.toString().includes(query) ||
      (member.studentId && member.studentId.toLowerCase().includes(query))
    );
  });

  // Pagination calculations
  const totalPages = Math.ceil(filteredMembers.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedMembers = filteredMembers.slice(startIndex, endIndex);

  // Reset to page 1 when search query or club changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedClub]);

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

  // Handle position holder change from position card
  const handleChangePositionHolder = (position: string, holder?: PositionHolder) => {
    setSelectedPosition({ position, holder });
    setShowChangePositionHolderModal(true);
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
      <div className="space-y-6">
        {/* Header skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-64" />
          </div>
          <div className="flex gap-3">
            <Skeleton className="h-10 w-24 rounded-xl" />
            <Skeleton className="h-10 w-32 rounded-xl" />
          </div>
        </div>
        {/* Stats cards skeleton */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bg-card rounded-2xl p-5 border border-border shadow-card">
              <div className="flex items-center justify-between mb-4">
                <Skeleton className="h-10 w-10 rounded-xl" />
                <Skeleton className="h-6 w-16 rounded-full" />
              </div>
              <Skeleton className="h-8 w-16 mb-1" />
              <Skeleton className="h-3 w-28" />
            </div>
          ))}
        </div>
        {/* Club tabs + member table skeleton */}
        <div className="bg-card rounded-2xl border border-border shadow-card overflow-hidden">
          {/* Tab bar */}
          <div className="flex gap-1 p-4 border-b border-border">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-9 w-32 rounded-lg" />)}
          </div>
          {/* Table skeleton */}
          <div className="p-4 space-y-3">
            <div className="flex justify-between items-center mb-4">
              <Skeleton className="h-9 w-64 rounded-xl" />
              <Skeleton className="h-9 w-32 rounded-xl" />
            </div>
            <div className="space-y-2">
              {/* Header row */}
              <div className="grid grid-cols-5 gap-4 pb-2 border-b border-border">
                {[1, 2, 3, 4, 5].map((h) => <Skeleton key={h} className="h-3 w-20" />)}
              </div>
              {/* Data rows */}
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="grid grid-cols-5 gap-4 py-3 border-b border-border/50">
                  <div className="flex items-center gap-3">
                    <Skeleton className="w-8 h-8 rounded-full flex-shrink-0" />
                    <Skeleton className="h-3.5 w-24" />
                  </div>
                  <Skeleton className="h-3.5 w-32" />
                  <Skeleton className="h-6 w-20 rounded-full" />
                  <Skeleton className="h-6 w-16 rounded-full" />
                  <div className="flex gap-1.5">
                    <Skeleton className="h-7 w-7 rounded-lg" />
                    <Skeleton className="h-7 w-7 rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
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
                onChangeHolder={handleChangePositionHolder}
              />
              <PositionCard
                position="VicePresident"
                displayName="Vice President"
                holder={currentClubSummary.vicePresident}
                available={currentClubSummary.vicePresidentAvailable}
                clubType={selectedClub}
                onEdit={handleEditPosition}
                onChangeHolder={handleChangePositionHolder}
              />
              <PositionCard
                position="Secretary"
                holder={currentClubSummary.secretary}
                available={currentClubSummary.secretaryAvailable}
                clubType={selectedClub}
                onEdit={handleEditPosition}
                onChangeHolder={handleChangePositionHolder}
              />
              <PositionCard
                position="Treasurer"
                holder={currentClubSummary.treasurer}
                available={currentClubSummary.treasurerAvailable}
                clubType={selectedClub}
                onEdit={handleEditPosition}
                onChangeHolder={handleChangePositionHolder}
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
                        {searchQuery ? "No members found matching your search" : "No regular members in this club yet"}
                      </td>
                    </tr>
                  ) : (
                    paginatedMembers.map((member) => {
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

          {/* Member count and pagination */}
          <div className="mt-4 flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              {filteredMembers.length === 0 
                ? "No members to display"
                : `Showing ${startIndex + 1}-${Math.min(endIndex, filteredMembers.length)} of ${filteredMembers.length} members`}
              {filteredMembers.length !== regularMembers.length && filteredMembers.length > 0 && ` (${regularMembers.length} regular members)`}
            </div>
            
            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-3 py-1.5 text-sm font-medium rounded-lg border border-border bg-background hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                    // Show first, last, current, and adjacent pages
                    if (
                      page === 1 ||
                      page === totalPages ||
                      Math.abs(page - currentPage) <= 1
                    ) {
                      return (
                        <button
                          key={page}
                          onClick={() => setCurrentPage(page)}
                          className={cn(
                            "w-8 h-8 text-sm font-medium rounded-lg transition-colors",
                            currentPage === page
                              ? "gradient-primary text-white"
                              : "border border-border hover:bg-muted"
                          )}
                        >
                          {page}
                        </button>
                      );
                    } else if (
                      (page === 2 && currentPage > 3) ||
                      (page === totalPages - 1 && currentPage < totalPages - 2)
                    ) {
                      return <span key={page} className="px-1 text-muted-foreground">...</span>;
                    }
                    return null;
                  })}
                </div>
                
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-3 py-1.5 text-sm font-medium rounded-lg border border-border bg-background hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Next
                </button>
              </div>
            )}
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

      {showChangePositionHolderModal && selectedPosition && (
        <ChangePositionHolderModal
          position={selectedPosition.position}
          currentHolder={selectedPosition.holder}
          clubType={selectedClub}
          clubMembers={clubMembers}
          highPositionHolders={highPositionHolders}
          onClose={() => {
            setShowChangePositionHolderModal(false);
            setSelectedPosition(null);
          }}
          onSuccess={() => {
            setShowChangePositionHolderModal(false);
            setSelectedPosition(null);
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
  onChangeHolder: (position: string, holder?: PositionHolder) => void;
}

const PositionCard = ({ position, displayName, holder, available, onChangeHolder }: PositionCardProps) => {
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
            onClick={() => onChangeHolder(position, holder)}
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
          <button
            onClick={() => onChangeHolder(position, undefined)}
            className="mt-2 text-xs text-primary hover:underline flex items-center gap-1 mx-auto"
          >
            <UserPlus className="w-3 h-3" />
            Assign
          </button>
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

// =====================================
// CHANGE POSITION HOLDER MODAL
// =====================================
interface ChangePositionHolderModalProps {
  position: string;
  currentHolder?: PositionHolder;
  clubType: string;
  clubMembers: PositionHolder[];
  highPositionHolders: HighPositionHolder[];
  onClose: () => void;
  onSuccess: () => void;
}

const ChangePositionHolderModal = ({ position, currentHolder, clubType, clubMembers, highPositionHolders, onClose, onSuccess }: ChangePositionHolderModalProps) => {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUser, setSelectedUser] = useState<PositionHolder | null>(null);
  const [validation, setValidation] = useState<PositionValidationResult | null>(null);
  const [isValidating, setIsValidating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  // Alert modal state
  const [alertModal, setAlertModal] = useState<{
    isOpen: boolean;
    type: "success" | "warning" | "error" | "confirm";
    title: string;
    message: string;
    details?: string[];
    onConfirm?: () => void;
  }>({ isOpen: false, type: "success", title: "", message: "" });
  
  const clubConfig = CLUB_CONFIG[clubType];
  const posConfig = POSITION_CONFIG[position] || POSITION_CONFIG.Member;
  const PosIcon = posConfig.icon;
  const debouncedSearch = useDebounce(searchQuery, 300);
  const targetPositionRank = getPositionRank(position);

  // Use highPositionHolders to check if a user has a high position in another club
  const getUserHighPositionInfo = (userId: number) => {
    return highPositionHolders.find(h => h.userId === userId && h.clubType !== clubType);
  };

  // Filter eligible members
  const eligibleMembers = clubMembers.filter((member) => {
    // Exclude current holder
    if (currentHolder && member.userId === currentHolder.userId) return false;

    // Do not show members whose current club position is higher than the position being assigned.
    if (getPositionRank(member.position) < targetPositionRank) return false;
    
    // Check if user has high position in another club using highPositionHolders
    const highPosInOtherClub = getUserHighPositionInfo(member.userId);
    if (highPosInOtherClub) return false;
    
    // Filter by search query
    if (debouncedSearch.trim()) {
      const query = debouncedSearch.toLowerCase();
      return (
        member.fullName.toLowerCase().includes(query) ||
        member.email.toLowerCase().includes(query) ||
        (member.studentId && member.studentId.toLowerCase().includes(query))
      );
    }
    
    return true;
  });

  // Validate assignment when user is selected
  useEffect(() => {
    const validate = async () => {
      if (!selectedUser) {
        setValidation(null);
        return;
      }
      
      try {
        setIsValidating(true);
        const result = await clubPositionService.validateAssignment({
          userId: selectedUser.userId,
          clubType,
          position,
        });
        setValidation(result);
      } catch (err) {
        console.error("Validation failed:", err);
      } finally {
        setIsValidating(false);
      }
    };
    validate();
  }, [selectedUser, clubType, position]);

  const handleSubmit = async (replaceExisting = false) => {
    if (!selectedUser) return;
    
    const positionName = position === "VicePresident" ? "Vice President" : position;
    const clubName = clubConfig?.label || clubType;
    
    // If position is taken and we're not replacing, show confirmation modal
    if (!replaceExisting && validation?.positionAlreadyTaken && validation?.canReplaceCurrentHolder) {
      setAlertModal({
        isOpen: true,
        type: "confirm",
        title: "Position Already Occupied",
        message: `The ${positionName} position in ${clubName} is currently held by ${validation.currentHolderName}.`,
        details: [
          `${selectedUser.fullName} will become the new ${positionName}`,
          `${validation.currentHolderName} will be demoted to Member`
        ],
        onConfirm: () => handleSubmit(true),
      });
      return;
    }
    
    try {
      setSubmitting(true);
      
      await clubPositionService.assignPosition({
        userId: selectedUser.userId,
        clubType,
        position,
        replaceExisting: true, // Always replace since we're changing position holder
      });
      
      // Show success alert modal
      const details = currentHolder 
        ? [
            `${selectedUser.fullName} is now the ${positionName}`,
            `${currentHolder.fullName} has been demoted to Member`
          ]
        : [`${selectedUser.fullName} is now the ${positionName}`];
      
      setAlertModal({
        isOpen: true,
        type: "success",
        title: "Position Assigned Successfully!",
        message: `The ${positionName} of ${clubName} has been updated.`,
        details,
        onConfirm: () => {
          onSuccess();
        },
      });
      
      toast({ 
        title: "Position Assigned", 
        description: `${selectedUser.fullName} is now the ${positionName}`, 
        type: "success" 
      });
    } catch (err: any) {
      setAlertModal({
        isOpen: true,
        type: "error",
        title: "Assignment Failed",
        message: err.response?.data?.message || "Failed to update position. Please try again.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAlertClose = () => {
    const wasSuccess = alertModal.type === "success";
    setAlertModal({ ...alertModal, isOpen: false });
    if (wasSuccess) {
      onSuccess();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-card rounded-2xl shadow-xl w-full max-w-lg mx-4 max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", posConfig.bgColor)}>
              <PosIcon className={cn("w-5 h-5", posConfig.color)} />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">
                Change {position === "VicePresident" ? "Vice President" : position}
              </h2>
              <p className="text-xs text-muted-foreground">{clubConfig?.label}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-muted transition-colors">
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4 overflow-y-auto max-h-[60vh]">
          {/* Current Holder */}
          {currentHolder && (
            <div className="p-4 bg-muted/50 rounded-xl">
              <p className="text-xs text-muted-foreground mb-2">Current Holder</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-white font-semibold">
                  {currentHolder.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                </div>
                <div>
                  <p className="font-medium text-foreground">{currentHolder.fullName}</p>
                  <p className="text-xs text-muted-foreground">{currentHolder.email}</p>
                </div>
              </div>
              <p className="text-xs text-amber-600 mt-2">
                <AlertCircle className="w-3 h-3 inline mr-1" />
                Will be demoted to Member when replaced
              </p>
            </div>
          )}

          {/* Search Bar */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Search Club Members
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by name, email, or student ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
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
            <p className="text-xs text-muted-foreground mt-1">
              Only showing club members eligible for this position
            </p>
          </div>

          {/* Eligible Members List */}
          <div className="border border-border rounded-xl max-h-48 overflow-y-auto">
            {clubMembers.length === 0 ? (
              <div className="p-4 text-center">
                <p className="text-sm text-muted-foreground">No members in this club yet.</p>
                <p className="text-xs text-muted-foreground mt-1">Add members to the club first using the "Add Member" button.</p>
              </div>
            ) : eligibleMembers.length === 0 ? (
              <div className="p-4 text-center text-sm text-muted-foreground">
                {debouncedSearch ? "No matching members found" : "No eligible members available (all members either hold this position or have a high position in another club)"}
              </div>
            ) : (
              eligibleMembers.map((member) => {
                const isSelected = selectedUser?.userId === member.userId;
                
                return (
                  <button
                    key={member.userId}
                    onClick={() => setSelectedUser(isSelected ? null : member)}
                    className={cn(
                      "w-full px-4 py-3 text-left transition-colors border-b border-border last:border-0",
                      isSelected
                        ? "bg-primary/5 border-primary"
                        : "hover:bg-muted"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold",
                          isSelected ? "gradient-primary text-white" : "bg-muted text-muted-foreground"
                        )}>
                          {member.fullName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                        </div>
                        <div>
                          <p className="font-medium text-foreground text-sm">{member.fullName}</p>
                          <p className="text-xs text-muted-foreground">{member.email}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium",
                          POSITION_CONFIG[member.position]?.bgColor,
                          POSITION_CONFIG[member.position]?.color
                        )}>
                          {member.positionDisplayName}
                        </span>
                      </div>
                    </div>
                    {isSelected && (
                      <div className="mt-2 flex items-center gap-1 text-xs text-primary">
                        <CheckCircle2 className="w-3 h-3" />
                        Selected
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Validation Result */}
          {selectedUser && (
            <>
              {isValidating && (
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Validating...
                </div>
              )}
              
              {validation && !isValidating && (
                <div className={cn(
                  "p-3 rounded-xl text-sm",
                  validation.isValid || (validation.positionAlreadyTaken && validation.canReplaceCurrentHolder)
                    ? "bg-green-500/10 text-green-700"
                    : "bg-red-500/10 text-red-700"
                )}>
                  {validation.isValid ? (
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4" />
                      Ready to assign {selectedUser.fullName} as {position === "VicePresident" ? "Vice President" : position}
                    </div>
                  ) : validation.positionAlreadyTaken && validation.canReplaceCurrentHolder ? (
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-600" />
                      <span className="text-amber-700">
                        {validation.currentHolderName} will be demoted to Member
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4" />
                      {validation.message}
                    </div>
                  )}
                </div>
              )}
            </>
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
            disabled={!selectedUser || isValidating || (validation && !validation.isValid && !(validation.positionAlreadyTaken && validation.canReplaceCurrentHolder)) || submitting}
            className={cn(
              "px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-all",
              !selectedUser || isValidating || (validation && !validation.isValid && !(validation.positionAlreadyTaken && validation.canReplaceCurrentHolder)) || submitting
                ? "bg-muted-foreground/50 cursor-not-allowed"
                : "gradient-primary hover:opacity-90 shadow-md"
            )}
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                Assigning...
              </>
            ) : (
              `Assign ${position === "VicePresident" ? "Vice President" : position}`
            )}
          </button>
        </div>
      </div>
      
      {/* Custom Alert Modal */}
      <AlertModal
        isOpen={alertModal.isOpen}
        onClose={handleAlertClose}
        type={alertModal.type}
        title={alertModal.title}
        message={alertModal.message}
        details={alertModal.details}
        onConfirm={alertModal.onConfirm}
        confirmText="Yes, Proceed"
        cancelText="Cancel"
      />
    </div>
  );
};

export default ClubManagementPage;
