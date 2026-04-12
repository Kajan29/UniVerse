import React, { useState, useEffect, useCallback } from "react";
import {
  Users, Calendar, Star, Trophy, FileImage, AlertTriangle,
  TrendingUp, TrendingDown, Activity, Bell, Clock, Loader2, RefreshCw,
  type LucideIcon
} from "lucide-react";
import { cn } from "../../../utils/cn";
import { ChartsSection } from "./ChartsSection";
import { QuickActions } from "./QuickActions";
import { Skeleton } from "../../ui/skeleton";

const API_BASE = "/api/admin";

interface DashboardStats {
  totalUsers: number;
  totalAdmins: number;
  normalStudentCount: number;
  mediaClubCount: number;
  sportsClubCount: number;
  eventManagementCount: number;
  logins: {
    totalLogins: number;
    successfulLogins: number;
    failedLogins: number;
    uniqueUsers: number;
  };
  lastUpdated: string;
}

interface UserDistribution {
  byStatus: { name: string; value: number; color: string }[];
  byRole: { name: string; value: number; color: string }[];
  total: number;
}

interface UserGrowth {
  month: string;
  year: number;
  users: number;
}

const iconMap: Record<string, LucideIcon> = {
  Users, Calendar, Star, Trophy, FileImage, AlertTriangle,
};

const recentActivity = [
  { id: 1, action: "New student registered", user: "Marcus Lee", time: "2 min ago", type: "success" },
  { id: 2, action: "Booking conflict detected", user: "Hall A – Friday", time: "15 min ago", type: "warning" },
  { id: 3, action: "Event published", user: "Annual Sports Day", time: "1 hr ago", type: "info" },
  { id: 4, action: "User account blocked", user: "David Lee", time: "3 hr ago", type: "error" },
  { id: 5, action: "Report generated", user: "Q1 Analytics", time: "5 hr ago", type: "success" },
  { id: 6, action: "Tournament created", user: "Football League 2025", time: "Yesterday", type: "info" },
];

const activityDot: Record<string, string> = {
  success: "bg-green-500",
  warning: "bg-yellow-500",
  info: "bg-blue-500",
  error: "bg-red-500",
};

const upcomingEvents = [
  { title: "Annual Sports Day", date: "Feb 25", venue: "Main Ground", attendees: 320 },
  { title: "Media Showcase", date: "Mar 02", venue: "Auditorium B", attendees: 180 },
  { title: "Admin Orientation", date: "Mar 08", venue: "Conference Room 1", attendees: 45 },
];

export const DashboardOverview = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [distribution, setDistribution] = useState<UserDistribution | null>(null);
  const [userGrowth, setUserGrowth] = useState<UserGrowth[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("accessToken");
      const headers = { "Authorization": `Bearer ${token}` };

      const [statsRes, distributionRes, growthRes] = await Promise.all([
        fetch(`${API_BASE}/dashboard`, { headers }),
        fetch(`${API_BASE}/user-distribution`, { headers }),
        fetch(`${API_BASE}/user-growth`, { headers }),
      ]);

      if (statsRes.ok) {
        const data = await statsRes.json();
        setStats(data);
      }
      if (distributionRes.ok) {
        const data = await distributionRes.json();
        setDistribution(data);
      }
      if (growthRes.ok) {
        const data = await growthRes.json();
        setUserGrowth(data);
      }
      setLastRefresh(new Date());
    } catch (error) {
      console.error("Failed to fetch dashboard data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  // Initial fetch and auto-refresh every 30 seconds
  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000); // Auto-refresh every 30 seconds
    return () => clearInterval(interval);
  }, []);

  // Calculate pending users (inactive and not locked)
  const pendingUsers = stats ? stats.totalUsers - (distribution?.byStatus.find(s => s.name === "Active")?.value || 0) - (distribution?.byStatus.find(s => s.name === "Blocked")?.value || 0) : 0;

  // Build stats display from real data
  const statsDisplay = stats ? [
    { id: "1", title: "Total Users", value: stats.totalUsers, growth: 0, icon: "Users", gradient: "gradient-primary" },
    { id: "2", title: "Normal Students", value: stats.normalStudentCount, growth: 0, icon: "Users", gradient: "gradient-info" },
    { id: "3", title: "Media Club", value: stats.mediaClubCount, growth: 0, icon: "FileImage", gradient: "gradient-red" },
    { id: "4", title: "Sports Club", value: stats.sportsClubCount, growth: 0, icon: "Trophy", gradient: "gradient-success" },
    { id: "5", title: "Event Management", value: stats.eventManagementCount, growth: 0, icon: "Calendar", gradient: "gradient-warning" },
    { id: "6", title: "Total Admins", value: stats.totalAdmins, growth: 0, icon: "Users", gradient: "gradient-primary" },
  ] : [];

  return (
    <div className="space-y-5">
      {/* Welcome banner */}
      <div className="gradient-hero rounded-2xl p-5 md:p-7 text-white relative overflow-hidden shadow-card">
        <div className="absolute -top-10 -right-10 w-48 h-48 rounded-full bg-white/5" />
        <div className="absolute -bottom-16 right-8 w-64 h-64 rounded-full bg-white/5" />
        <div className="absolute top-6 right-28 w-24 h-24 rounded-full bg-red-500/15" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1">
              <p className="text-white/60 text-sm font-medium">
                {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
              </p>
              <button
                onClick={() => fetchData()}
                disabled={isLoading}
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white/80 hover:text-white text-xs font-medium transition-all disabled:opacity-50"
              >
                <RefreshCw size={12} className={isLoading ? "animate-spin" : ""} />
                {isLoading ? "Updating..." : "Refresh"}
              </button>
              {!isLoading && (
                <span className="text-white/40 text-[10px]">
                  Updated {lastRefresh.toLocaleTimeString()}
                </span>
              )}
            </div>
            <h1 className="text-2xl md:text-3xl font-bold mb-1.5">Welcome back, Admin 👋</h1>
            <p className="text-white/70 text-sm md:text-base max-w-lg">
              {isLoading ? "Loading your dashboard..." : (
                <>Here's your university activity summary. You have <span className="text-white font-semibold">{stats?.totalUsers || 0} users</span>, <span className="text-white font-semibold">{stats?.logins.uniqueUsers || 0} active today</span>, and <span className="text-white font-semibold">{stats?.totalAdmins || 0} admins</span>.</>
              )}
            </p>
          </div>
          <div className="flex gap-2 sm:gap-3 flex-shrink-0 flex-wrap sm:flex-nowrap">
            {[
              { label: "Total Users", value: isLoading ? "..." : (stats?.totalUsers || 0).toString(), icon: Users },
              { label: "Active Today", value: isLoading ? "..." : (stats?.logins.uniqueUsers || 0).toString(), icon: Activity },
              { label: "Logins Today", value: isLoading ? "..." : (stats?.logins.totalLogins || 0).toString(), icon: Clock },
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="bg-white/10 rounded-xl px-3 sm:px-4 py-2.5 sm:py-3 backdrop-blur-sm text-center min-w-[68px] border border-white/10">
                <Icon size={14} className="text-white/60 mx-auto mb-1" />
                <p className="text-white font-bold text-xl leading-none">{value}</p>
                <p className="text-white/60 text-[10px] mt-1 whitespace-nowrap">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {isLoading ? (
          <>
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-card rounded-2xl p-4 border border-border shadow-card">
                <Skeleton className="w-10 h-10 rounded-xl mb-3" />
                <Skeleton className="h-3 w-20 mb-2" />
                <Skeleton className="h-7 w-14" />
              </div>
            ))}
          </>
        ) : (
          statsDisplay.map((stat) => {
            const Icon = iconMap[stat.icon];
            return (
              <div
                key={stat.id}
                className="bg-card rounded-2xl p-4 border border-border shadow-card hover:shadow-card-hover transition-all duration-300 hover:-translate-y-1 cursor-pointer group"
              >
                <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-3 shadow-md transition-transform duration-300 group-hover:scale-110", stat.gradient)}>
                  {Icon && <Icon size={18} className="text-white" />}
                </div>
                <p className="text-xs text-muted-foreground font-medium leading-tight mb-1">{stat.title}</p>
                <p className="text-2xl font-bold text-foreground tabular-nums">{stat.value.toLocaleString()}</p>
              </div>
            );
          })
        )}
      </div>

      {/* Charts + sidebar panels */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Charts take 2 cols */}
        <div className="xl:col-span-2 space-y-4">
          <ChartsSection userGrowth={userGrowth} distribution={distribution} isLoading={isLoading} />
        </div>

        {/* Right column */}
        <div className="space-y-4">
          {/* Upcoming Events */}
          <div className="bg-card rounded-2xl p-5 border border-border shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground text-sm">Upcoming Events</h3>
              <button className="text-xs text-primary font-medium hover:underline">View all</button>
            </div>
            <div className="space-y-3">
              {upcomingEvents.map((e, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 hover:bg-muted/60 transition-colors">
                  <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center flex-shrink-0 text-white text-[10px] font-bold text-center leading-tight">
                    {e.date.split(" ")[0]}<br />{e.date.split(" ")[1]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">{e.title}</p>
                    <p className="text-xs text-muted-foreground">{e.venue}</p>
                  </div>
                  <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium flex-shrink-0">
                    {e.attendees}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="bg-card rounded-2xl p-5 border border-border shadow-card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-foreground text-sm">Recent Activity</h3>
              <Bell size={14} className="text-muted-foreground" />
            </div>
            <div className="space-y-3">
              {recentActivity.map((a) => (
                <div key={a.id} className="flex items-start gap-3">
                  <div className={cn("w-2 h-2 rounded-full mt-1.5 flex-shrink-0", activityDot[a.type])} />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-foreground">{a.action}</p>
                    <p className="text-xs text-muted-foreground truncate">{a.user}</p>
                  </div>
                  <span className="text-[10px] text-muted-foreground whitespace-nowrap">{a.time}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Actions */}
          <QuickActions />
        </div>
      </div>
    </div>
  );
};
