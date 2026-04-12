import { useState, useEffect } from "react";
import {
  BarChart3,
  TrendingUp,
  Users,
  Calendar,
  Camera,
  Trophy,
  BookOpen,
  Download,
  RefreshCw,
  Loader2,
  FileText,
  Activity,
  PieChart as PieChartIcon,
  ArrowUpRight,
  ArrowDownRight,
  Filter,
  Clock,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  BarChart,
  Bar,
  AreaChart,
  Area,
  ComposedChart,
} from "recharts";
import { cn } from "../../../utils/cn";
import { mediaAnalyticsService, type MediaAnalyticsResponse } from "../../../services/mediaAnalyticsService";
import { Skeleton } from "../../ui/skeleton";
import { eventManagementService } from "../../../services/eventManagementService";
import { studyAreaBookingService, type StudyAreaAdminBookingSummary, type StudySeatBooking } from "../../../services/studyAreaBookingService";
import studyRoomService from "../../../services/studyRoomService";
import type { EventDashboardStats, EventFunctionListItem } from "../../../types/eventManagement";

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

type TimePeriod = "week" | "month" | "quarter" | "year";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-card border border-border rounded-xl px-3 py-2 shadow-lg">
        <p className="text-xs font-semibold text-foreground">{label}</p>
        {payload.map((entry: any, i: number) => (
          <p key={i} className="text-xs" style={{ color: entry.color }}>
            {entry.name}: {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

const StatCard = ({ 
  title, 
  value, 
  change, 
  icon: Icon, 
  gradient,
  subtitle 
}: { 
  title: string; 
  value: string | number; 
  change?: number; 
  icon: any;
  gradient: string;
  subtitle?: string;
}) => (
  <div className="bg-card rounded-2xl p-5 border border-border shadow-card hover:shadow-card-hover transition-all duration-300 group">
    <div className="flex items-start justify-between">
      <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center shadow-md", gradient)}>
        <Icon size={22} className="text-white" />
      </div>
      {change !== undefined && (
        <div className={cn(
          "flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium",
          change >= 0 ? "bg-green-500/10 text-green-500" : "bg-red-500/10 text-red-500"
        )}>
          {change >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          {Math.abs(change)}%
        </div>
      )}
    </div>
    <div className="mt-4">
      <p className="text-3xl font-bold text-foreground tabular-nums">
        {typeof value === 'number' ? value.toLocaleString() : value}
      </p>
      <p className="text-sm text-muted-foreground mt-1">{title}</p>
      {subtitle && <p className="text-xs text-muted-foreground/70 mt-0.5">{subtitle}</p>}
    </div>
  </div>
);

const ChartCard = ({ 
  title, 
  subtitle, 
  children,
  action 
}: { 
  title: string; 
  subtitle?: string; 
  children: React.ReactNode;
  action?: React.ReactNode;
}) => (
  <div className="bg-card rounded-2xl p-5 shadow-card border border-border">
    <div className="flex items-start justify-between mb-4">
      <div>
        <h3 className="font-semibold text-foreground">{title}</h3>
        {subtitle && <p className="text-xs text-muted-foreground mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
    {children}
  </div>
);

const SectionHeader = ({ 
  icon: Icon, 
  title, 
  description 
}: { 
  icon: any; 
  title: string; 
  description: string;
}) => (
  <div className="flex items-center gap-4 mb-6">
    <div className="w-12 h-12 rounded-2xl gradient-primary flex items-center justify-center shadow-lg">
      <Icon size={22} className="text-white" />
    </div>
    <div>
      <h2 className="text-xl font-bold text-foreground">{title}</h2>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  </div>
);

export const ReportsAnalyticsPage = () => {
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("month");
  const [isLoading, setIsLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date>(new Date());
  
  // Data states
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [userDistribution, setUserDistribution] = useState<UserDistribution | null>(null);
  const [userGrowth, setUserGrowth] = useState<UserGrowth[]>([]);
  const [mediaAnalytics, setMediaAnalytics] = useState<MediaAnalyticsResponse | null>(null);
  const [eventStats, setEventStats] = useState<EventDashboardStats | null>(null);
  const [eventsList, setEventsList] = useState<EventFunctionListItem[]>([]);
  const [studyAreaSummary, setStudyAreaSummary] = useState<StudyAreaAdminBookingSummary | null>(null);
  const [studyBookings, setStudyBookings] = useState<StudySeatBooking[]>([]);
  const [studyRoomCount, setStudyRoomCount] = useState<number>(0);

  const fetchAllData = async () => {
    setIsLoading(true);
    try {
      const token = localStorage.getItem("accessToken");
      const headers = { "Authorization": `Bearer ${token}` };

      // Fetch all data in parallel
      const [
        statsRes, 
        distributionRes, 
        growthRes,
        mediaRes,
        eventStatsRes,
        eventsRes,
        studyRes,
        studyBookingsRes,
        studyRoomsRes,
      ] = await Promise.all([
        fetch(`${API_BASE}/dashboard`, { headers }).catch(() => null),
        fetch(`${API_BASE}/user-distribution`, { headers }).catch(() => null),
        fetch(`${API_BASE}/user-growth`, { headers }).catch(() => null),
        mediaAnalyticsService.getAnalytics(timePeriod === "week" ? "week" : timePeriod === "year" ? "year" : "month").catch(() => null),
        eventManagementService.getDashboardStats().catch(() => null),
        eventManagementService.getFunctions().catch(() => null),
        studyAreaBookingService.getAdminSummary().catch(() => null),
        studyAreaBookingService.getAdminBookings().catch(() => null),
        studyRoomService.getRooms().catch(() => null),
      ]);

      if (statsRes?.ok) setDashboardStats(await statsRes.json());
      if (distributionRes?.ok) setUserDistribution(await distributionRes.json());
      if (growthRes?.ok) setUserGrowth(await growthRes.json());
      if (mediaRes) setMediaAnalytics(mediaRes);
      if (eventStatsRes) setEventStats(eventStatsRes);
      if (eventsRes) setEventsList(eventsRes);
      if (studyRes) setStudyAreaSummary(studyRes);
      if (studyBookingsRes) setStudyBookings(studyBookingsRes);
      if (studyRoomsRes) setStudyRoomCount(studyRoomsRes.length);

      setLastRefresh(new Date());
    } catch (error) {
      console.error("Failed to fetch analytics data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, [timePeriod]);

  // Calculate derived statistics
  const totalClubMembers = (dashboardStats?.mediaClubCount || 0) + 
                          (dashboardStats?.sportsClubCount || 0) + 
                          (dashboardStats?.eventManagementCount || 0);
  
  const loginSuccessRate = dashboardStats?.logins.totalLogins 
    ? Math.round((dashboardStats.logins.successfulLogins / dashboardStats.logins.totalLogins) * 100) 
    : 0;

  // Event analytics data
  const eventCategoryData = eventsList.reduce((acc, event) => {
    const category = event.category || 'Other';
    const existing = acc.find(item => item.name === category);
    if (existing) {
      existing.value += 1;
    } else {
      acc.push({ name: category, value: 1 });
    }
    return acc;
  }, [] as { name: string; value: number }[]);

  const eventStatusData = eventsList.reduce((acc, event) => {
    const status = event.status || 'Unknown';
    const existing = acc.find(item => item.name === status);
    if (existing) {
      existing.value += 1;
    } else {
      acc.push({ name: status, value: 1 });
    }
    return acc;
  }, [] as { name: string; value: number }[]);

  const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

  // Generate monthly event data
  const monthlyEventData = Array.from({ length: 6 }, (_, i) => {
    const date = new Date();
    date.setMonth(date.getMonth() - (5 - i));
    const monthStr = date.toLocaleString('default', { month: 'short' });
    const eventsInMonth = eventsList.filter(e => {
      const eventDate = new Date(e.eventDate);
      return eventDate.getMonth() === date.getMonth() && eventDate.getFullYear() === date.getFullYear();
    }).length;
    const registrationsInMonth = eventsList
      .filter(e => {
        const eventDate = new Date(e.eventDate);
        return eventDate.getMonth() === date.getMonth() && eventDate.getFullYear() === date.getFullYear();
      })
      .reduce((sum, e) => sum + (e.currentAttendees || 0), 0);
    return {
      month: monthStr,
      events: eventsInMonth,
      registrations: registrationsInMonth,
    };
  });

  if (isLoading) {
    return (
      <div className="space-y-8">
        {/* Header skeleton */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <Skeleton className="h-8 w-52" />
            <Skeleton className="h-4 w-64" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-10 w-64 rounded-xl" />
            <Skeleton className="h-10 w-24 rounded-xl" />
            <Skeleton className="h-10 w-32 rounded-xl" />
          </div>
        </div>
        {/* Overview stats skeleton — 6 cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-card rounded-2xl p-4 border border-border shadow-card">
              <Skeleton className="w-9 h-9 rounded-xl mb-3" />
              <Skeleton className="h-7 w-14 mb-1" />
              <Skeleton className="h-3 w-20" />
            </div>
          ))}
        </div>
        {/* Charts row skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 bg-card rounded-2xl p-5 border border-border shadow-card">
            <Skeleton className="h-4 w-36 mb-1" />
            <Skeleton className="h-3 w-48 mb-4" />
            <Skeleton className="h-56 w-full rounded-xl" />
          </div>
          <div className="bg-card rounded-2xl p-5 border border-border shadow-card">
            <Skeleton className="h-4 w-28 mb-1" />
            <Skeleton className="h-3 w-36 mb-4" />
            <Skeleton className="h-56 w-full rounded-xl" />
          </div>
        </div>
        {/* Second charts row skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="bg-card rounded-2xl p-5 border border-border shadow-card">
              <Skeleton className="h-4 w-40 mb-1" />
              <Skeleton className="h-3 w-52 mb-4" />
              <Skeleton className="h-48 w-full rounded-xl" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-foreground">Reports & Analytics</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Comprehensive insights across all university systems
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Time Period Filter */}
          <div className="flex items-center gap-1 p-1 bg-muted/50 rounded-xl">
            {(["week", "month", "quarter", "year"] as TimePeriod[]).map((period) => (
              <button
                key={period}
                onClick={() => setTimePeriod(period)}
                className={cn(
                  "px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-lg transition-all",
                  timePeriod === period
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {period.charAt(0).toUpperCase() + period.slice(1)}
              </button>
            ))}
          </div>
          
          {/* Refresh Button */}
          <button
            onClick={() => fetchAllData()}
            disabled={isLoading}
            className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground transition-all text-sm font-medium"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          
          {/* Export Button */}
          <button className="flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl gradient-primary text-white text-sm font-semibold hover:opacity-90 transition-opacity shadow-md">
            <Download size={14} />
            <span className="hidden sm:inline">Export Report</span>
          </button>
        </div>
      </div>

      {/* Last Updated */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Clock size={12} />
        Last updated: {lastRefresh.toLocaleString()}
      </div>

      {/* ============== OVERVIEW SECTION ============== */}
      <section>
        <SectionHeader 
          icon={BarChart3} 
          title="Platform Overview" 
          description="Key metrics across all university systems" 
        />
        
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          <StatCard
            title="Total Users"
            value={dashboardStats?.totalUsers || 0}
            icon={Users}
            gradient="gradient-primary"
            subtitle="All registered accounts"
          />
          <StatCard
            title="Active Today"
            value={dashboardStats?.logins.uniqueUsers || 0}
            icon={Activity}
            gradient="gradient-success"
            subtitle="Unique logins today"
          />
          <StatCard
            title="Club Members"
            value={totalClubMembers}
            icon={Trophy}
            gradient="gradient-warning"
            subtitle="Across all clubs"
          />
          <StatCard
            title="Total Events"
            value={eventStats?.totalFunctions || 0}
            icon={Calendar}
            gradient="gradient-red"
            subtitle="Functions created"
          />
          <StatCard
            title="Media Uploads"
            value={mediaAnalytics?.stats.totalImages || 0}
            icon={Camera}
            gradient="gradient-info"
            subtitle="Gallery images"
          />
          <StatCard
            title="Login Success"
            value={`${loginSuccessRate}%`}
            icon={TrendingUp}
            gradient="gradient-primary"
            subtitle="Authentication rate"
          />
        </div>
      </section>

      {/* ============== USER ANALYTICS SECTION ============== */}
      <section>
        <SectionHeader 
          icon={Users} 
          title="User Analytics" 
          description="User growth, distribution, and engagement metrics" 
        />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* User Growth Chart */}
          <div className="lg:col-span-2">
            <ChartCard title="User Growth Trend" subtitle="Cumulative users over the past 12 months">
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={userGrowth} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="userGrowthFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="users"
                    stroke="hsl(var(--primary))"
                    strokeWidth={2}
                    fill="url(#userGrowthFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* User Role Distribution */}
          <div>
            <ChartCard title="Users by Role" subtitle="Membership distribution">
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={userDistribution?.byRole.filter(r => r.value > 0) || []}
                    cx="50%"
                    cy="45%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {(userDistribution?.byRole || []).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* User Status Distribution */}
          <div className="lg:col-span-3">
            <ChartCard title="User Status Overview" subtitle="Account status breakdown">
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 sm:gap-6">
                <div className="sm:col-span-1">
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={userDistribution?.byStatus.filter(s => s.value > 0) || []}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={70}
                        paddingAngle={4}
                        dataKey="value"
                      >
                        {(userDistribution?.byStatus || []).map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} strokeWidth={0} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="sm:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                  {(userDistribution?.byStatus || []).map((status, i) => (
                    <div key={i} className="bg-muted/30 rounded-xl p-4 hover:bg-muted/50 transition-colors">
                      <div className="flex items-center gap-2 mb-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: status.color }} />
                        <span className="text-xs font-medium text-muted-foreground">{status.name}</span>
                      </div>
                      <p className="text-2xl font-bold text-foreground">{status.value.toLocaleString()}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {userDistribution?.total ? Math.round((status.value / userDistribution.total) * 100) : 0}% of total
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </ChartCard>
          </div>
        </div>
      </section>

      {/* ============== EVENT ANALYTICS SECTION ============== */}
      <section>
        <SectionHeader 
          icon={Calendar} 
          title="Event Analytics" 
          description="Event management metrics and trends" 
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-4">
          <StatCard
            title="Total Events"
            value={eventStats?.totalFunctions || 0}
            icon={Calendar}
            gradient="gradient-primary"
          />
          <StatCard
            title="Upcoming"
            value={eventStats?.upcomingFunctions || 0}
            icon={Clock}
            gradient="gradient-info"
          />
          <StatCard
            title="Registrations"
            value={eventStats?.totalRegistrations || 0}
            icon={Users}
            gradient="gradient-success"
          />
          <StatCard
            title="Featured"
            value={eventStats?.featuredEvents || 0}
            icon={TrendingUp}
            gradient="gradient-warning"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Events & Registrations Trend */}
          <div className="lg:col-span-2">
            <ChartCard title="Events & Registrations" subtitle="Monthly trend over past 6 months">
              <ResponsiveContainer width="100%" height={280}>
                <ComposedChart data={monthlyEventData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="left" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                  <Bar yAxisId="left" dataKey="events" name="Events" fill="#6366f1" radius={[4, 4, 0, 0]} />
                  <Line yAxisId="right" type="monotone" dataKey="registrations" name="Registrations" stroke="#22c55e" strokeWidth={2} dot={{ fill: "#22c55e", r: 4 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Event Categories */}
          <div>
            <ChartCard title="Event Categories" subtitle="Distribution by type">
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={eventCategoryData}
                    cx="50%"
                    cy="45%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {eventCategoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Event Status */}
          <div className="lg:col-span-3">
            <ChartCard title="Event Status Breakdown" subtitle="Current status of all events">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
                {['Planning', 'Open', 'Closed', 'Completed', 'Cancelled'].map((status, i) => {
                  const count = eventStatusData.find(s => s.name === status)?.value || 0;
                  const statusColors: Record<string, string> = {
                    'Planning': 'bg-blue-500',
                    'Open': 'bg-green-500',
                    'Closed': 'bg-yellow-500',
                    'Completed': 'bg-purple-500',
                    'Cancelled': 'bg-red-500',
                  };
                  return (
                    <div key={status} className="bg-muted/30 rounded-xl p-4 text-center">
                      <div className={cn("w-3 h-3 rounded-full mx-auto mb-2", statusColors[status])} />
                      <p className="text-2xl font-bold text-foreground">{count}</p>
                      <p className="text-xs text-muted-foreground mt-1">{status}</p>
                    </div>
                  );
                })}
              </div>
            </ChartCard>
          </div>
        </div>
      </section>

      {/* ============== MEDIA ANALYTICS SECTION ============== */}
      <section>
        <SectionHeader 
          icon={Camera} 
          title="Media Club Analytics" 
          description="Gallery uploads, posters, and member activity" 
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-4">
          <StatCard
            title="Total Images"
            value={mediaAnalytics?.stats.totalImages || 0}
            icon={Camera}
            gradient="gradient-primary"
          />
          <StatCard
            title="AI Posters"
            value={mediaAnalytics?.stats.totalPosters || 0}
            icon={FileText}
            gradient="gradient-info"
          />
          <StatCard
            title="Pending Approvals"
            value={mediaAnalytics?.stats.pendingApprovals || 0}
            icon={Clock}
            gradient="gradient-warning"
          />
          <StatCard
            title="Storage Used"
            value={mediaAnalytics?.stats.storageUsed || '0 B'}
            icon={BarChart3}
            gradient="gradient-success"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Upload Trend */}
          <div className="lg:col-span-2">
            <ChartCard title="Upload Activity" subtitle="Images and posters over time">
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={mediaAnalytics?.uploadTrend || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="uploadsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="postersFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22c55e" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#22c55e" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                  <Area type="monotone" dataKey="uploads" name="Images" stroke="#6366f1" strokeWidth={2} fill="url(#uploadsFill)" />
                  <Area type="monotone" dataKey="posters" name="Posters" stroke="#22c55e" strokeWidth={2} fill="url(#postersFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Category Breakdown */}
          <div>
            <ChartCard title="Image Categories" subtitle="Distribution by category">
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={mediaAnalytics?.categoryBreakdown || []}
                    cx="50%"
                    cy="45%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {(mediaAnalytics?.categoryBreakdown || []).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Top Contributors */}
          <div className="lg:col-span-3">
            <ChartCard title="Top Contributors" subtitle="Most active media club members">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 sm:gap-4">
                {(mediaAnalytics?.topContributors || []).slice(0, 5).map((member, i) => (
                  <div key={member.id} className="bg-muted/30 rounded-xl p-4 text-center hover:bg-muted/50 transition-colors">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-primary/50 flex items-center justify-center mx-auto mb-3 text-white font-bold">
                      {i + 1}
                    </div>
                    <p className="text-sm font-semibold text-foreground truncate">{member.name}</p>
                    <p className="text-xs text-muted-foreground mt-1">{member.role}</p>
                    <div className="flex items-center justify-center gap-4 mt-3 text-xs">
                      <span className="text-primary font-medium">{member.uploadCount} uploads</span>
                      <span className="text-green-500 font-medium">{member.postersCreated} posters</span>
                    </div>
                  </div>
                ))}
              </div>
            </ChartCard>
          </div>
        </div>
      </section>

      {/* ============== STUDY AREA ANALYTICS SECTION ============== */}
      <section>
        <SectionHeader 
          icon={BookOpen} 
          title="Study Area Analytics" 
          description="Booking statistics, room utilization, and daily trends" 
        />

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-4">
          <StatCard
            title="Total Bookings"
            value={studyAreaSummary?.totalBookings || 0}
            icon={BookOpen}
            gradient="gradient-primary"
            subtitle="All time"
          />
          <StatCard
            title="Active Now"
            value={studyAreaSummary?.activeNowBookings || 0}
            icon={Activity}
            gradient="gradient-success"
            subtitle="Currently in use"
          />
          <StatCard
            title="Upcoming"
            value={studyAreaSummary?.upcomingBookings || 0}
            icon={Calendar}
            gradient="gradient-info"
            subtitle="Scheduled"
          />
          <StatCard
            title="Cancelled"
            value={studyAreaSummary?.cancelledBookings || 0}
            icon={Clock}
            gradient="gradient-red"
            subtitle="Cancelled bookings"
          />
          <StatCard
            title="Total Rooms"
            value={studyRoomCount}
            icon={BookOpen}
            gradient="gradient-warning"
            subtitle="Created rooms"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Daily Booking Trend */}
          <div className="lg:col-span-2">
            <ChartCard title="Booking Trend" subtitle="Bookings per day over the past 14 days">
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart
                  data={(() => {
                    const days: { date: string; bookings: number; cancellations: number }[] = [];
                    for (let i = 13; i >= 0; i--) {
                      const d = new Date();
                      d.setDate(d.getDate() - i);
                      const key = d.toISOString().slice(0, 10);
                      const label = d.toLocaleString('default', { month: 'short', day: 'numeric' });
                      const dayBookings = studyBookings.filter(b => b.startTimeUtc.slice(0, 10) === key && b.status === 'confirmed').length;
                      const dayCancellations = studyBookings.filter(b => b.startTimeUtc.slice(0, 10) === key && b.status === 'cancelled').length;
                      days.push({ date: label, bookings: dayBookings, cancellations: dayCancellations });
                    }
                    return days;
                  })()}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="studyBookingsFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="studyCancelFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#ef4444" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#ef4444" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                  <Area type="monotone" dataKey="bookings" name="Confirmed" stroke="#6366f1" strokeWidth={2} fill="url(#studyBookingsFill)" />
                  <Area type="monotone" dataKey="cancellations" name="Cancelled" stroke="#ef4444" strokeWidth={2} fill="url(#studyCancelFill)" />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Booking Status Donut */}
          <div>
            <ChartCard title="Booking Status" subtitle="Current distribution">
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={[
                      { name: 'Active Now', value: studyAreaSummary?.activeNowBookings || 0, color: '#22c55e' },
                      { name: 'Upcoming', value: studyAreaSummary?.upcomingBookings || 0, color: '#3b82f6' },
                      { name: 'Cancelled', value: studyAreaSummary?.cancelledBookings || 0, color: '#ef4444' },
                      { name: 'Past', value: Math.max(0, (studyAreaSummary?.totalBookings || 0) - (studyAreaSummary?.activeNowBookings || 0) - (studyAreaSummary?.upcomingBookings || 0) - (studyAreaSummary?.cancelledBookings || 0)), color: '#8b5cf6' },
                    ].filter(d => d.value > 0)}
                    cx="50%"
                    cy="45%"
                    innerRadius={55}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {[
                      { name: 'Active Now', value: studyAreaSummary?.activeNowBookings || 0, color: '#22c55e' },
                      { name: 'Upcoming', value: studyAreaSummary?.upcomingBookings || 0, color: '#3b82f6' },
                      { name: 'Cancelled', value: studyAreaSummary?.cancelledBookings || 0, color: '#ef4444' },
                      { name: 'Past', value: Math.max(0, (studyAreaSummary?.totalBookings || 0) - (studyAreaSummary?.activeNowBookings || 0) - (studyAreaSummary?.upcomingBookings || 0) - (studyAreaSummary?.cancelledBookings || 0)), color: '#8b5cf6' },
                    ].filter(d => d.value > 0).map((entry, index) => (
                      <Cell key={`study-cell-${index}`} fill={entry.color} strokeWidth={0} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                </PieChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Room-by-Room Bookings */}
          <div className="lg:col-span-2">
            <ChartCard title="Bookings by Room" subtitle="Room-level booking breakdown">
              <ResponsiveContainer width="100%" height={280}>
                <BarChart
                  data={(() => {
                    const roomMap: Record<string, { confirmed: number; cancelled: number }> = {};
                    studyBookings.forEach(b => {
                      const name = b.roomName || `Room ${b.roomId}`;
                      if (!roomMap[name]) roomMap[name] = { confirmed: 0, cancelled: 0 };
                      if (b.status === 'cancelled') roomMap[name].cancelled++;
                      else roomMap[name].confirmed++;
                    });
                    return Object.entries(roomMap)
                      .map(([name, counts]) => ({ name, ...counts }))
                      .sort((a, b) => (b.confirmed + b.cancelled) - (a.confirmed + a.cancelled))
                      .slice(0, 8);
                  })()}
                  margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                  <Bar dataKey="confirmed" name="Confirmed" fill="#6366f1" radius={[4, 4, 0, 0]} stackId="stack" />
                  <Bar dataKey="cancelled" name="Cancelled" fill="#ef4444" radius={[4, 4, 0, 0]} stackId="stack" />
                </BarChart>
              </ResponsiveContainer>
            </ChartCard>
          </div>

          {/* Pending Reports & utilization */}
          <div>
            <ChartCard title="Reports & Utilization" subtitle="Quick overview">
              <div className="grid grid-cols-1 gap-4">
                <div className="bg-muted/30 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-3 h-3 rounded-full bg-yellow-500" />
                    <span className="text-xs text-muted-foreground">Pending Reports</span>
                  </div>
                  <p className="text-2xl font-bold text-foreground">{studyAreaSummary?.pendingReportsCount || 0}</p>
                  <p className="text-xs text-muted-foreground mt-1">Awaiting admin review</p>
                </div>
                <div className="bg-muted/30 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-3 h-3 rounded-full bg-primary" />
                    <span className="text-xs text-muted-foreground">Utilization Rate</span>
                  </div>
                  <p className="text-2xl font-bold text-foreground">
                    {Math.round(((studyAreaSummary?.activeNowBookings || 0) / Math.max(studyAreaSummary?.totalBookings || 1, 1)) * 100)}%
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">Active / Total</p>
                </div>
                <div className="bg-muted/30 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="w-3 h-3 rounded-full bg-green-500" />
                    <span className="text-xs text-muted-foreground">Completion Rate</span>
                  </div>
                  <p className="text-2xl font-bold text-foreground">
                    {studyAreaSummary?.totalBookings
                      ? Math.round(((studyAreaSummary.totalBookings - (studyAreaSummary.cancelledBookings || 0)) / studyAreaSummary.totalBookings) * 100)
                      : 0}%
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">Non-cancelled rate</p>
                </div>
              </div>
            </ChartCard>
          </div>
        </div>
      </section>

      {/* ============== SPORTS ANALYTICS SECTION ============== */}
      <section>
        <SectionHeader 
          icon={Trophy} 
          title="Sports Club Analytics" 
          description="Sports membership and activity metrics" 
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <StatCard
            title="Sports Members"
            value={dashboardStats?.sportsClubCount || 0}
            icon={Trophy}
            gradient="gradient-success"
          />
          <StatCard
            title="Media Members"
            value={dashboardStats?.mediaClubCount || 0}
            icon={Camera}
            gradient="gradient-info"
          />
          <StatCard
            title="Event Members"
            value={dashboardStats?.eventManagementCount || 0}
            icon={Calendar}
            gradient="gradient-warning"
          />
          <StatCard
            title="Normal Students"
            value={dashboardStats?.normalStudentCount || 0}
            icon={Users}
            gradient="gradient-primary"
          />
        </div>

        {/* Club Membership Distribution */}
        <div className="mt-4">
          <ChartCard title="Club Membership Distribution" subtitle="Members across different clubs">
            <ResponsiveContainer width="100%" height={300}>
              <BarChart 
                data={[
                  { name: 'Sports Club', members: dashboardStats?.sportsClubCount || 0, fill: '#22c55e' },
                  { name: 'Media Club', members: dashboardStats?.mediaClubCount || 0, fill: '#6366f1' },
                  { name: 'Event Management', members: dashboardStats?.eventManagementCount || 0, fill: '#f59e0b' },
                  { name: 'Normal Students', members: dashboardStats?.normalStudentCount || 0, fill: '#3b82f6' },
                ]}
                layout="vertical"
                margin={{ top: 10, right: 30, left: 100, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }} axisLine={false} tickLine={false} width={90} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="members" radius={[0, 6, 6, 0]}>
                  {[
                    { name: 'Sports Club', fill: '#22c55e' },
                    { name: 'Media Club', fill: '#6366f1' },
                    { name: 'Event Management', fill: '#f59e0b' },
                    { name: 'Normal Students', fill: '#3b82f6' },
                  ].map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>
      </section>

      {/* ============== LOGIN ANALYTICS SECTION ============== */}
      <section>
        <SectionHeader 
          icon={Activity} 
          title="Authentication Analytics" 
          description="Login activity and security metrics" 
        />

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
          <StatCard
            title="Total Logins"
            value={dashboardStats?.logins.totalLogins || 0}
            icon={Activity}
            gradient="gradient-primary"
            subtitle="Today"
          />
          <StatCard
            title="Successful"
            value={dashboardStats?.logins.successfulLogins || 0}
            icon={TrendingUp}
            gradient="gradient-success"
            subtitle="Today"
          />
          <StatCard
            title="Failed Attempts"
            value={dashboardStats?.logins.failedLogins || 0}
            icon={TrendingUp}
            gradient="gradient-red"
            subtitle="Today"
          />
          <StatCard
            title="Unique Users"
            value={dashboardStats?.logins.uniqueUsers || 0}
            icon={Users}
            gradient="gradient-info"
            subtitle="Active today"
          />
        </div>

        <div className="mt-4">
          <ChartCard title="Login Success Rate" subtitle="Authentication performance">
            <div className="flex items-center gap-8">
              <div className="flex-1">
                <div className="h-4 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-green-500 to-green-400 rounded-full transition-all duration-500"
                    style={{ width: `${loginSuccessRate}%` }}
                  />
                </div>
                <div className="flex justify-between mt-2 text-xs text-muted-foreground">
                  <span>0%</span>
                  <span className="font-semibold text-foreground">{loginSuccessRate}% Success Rate</span>
                  <span>100%</span>
                </div>
              </div>
              <div className="text-center px-6 border-l border-border">
                <p className="text-4xl font-bold text-foreground">{dashboardStats?.totalAdmins || 0}</p>
                <p className="text-xs text-muted-foreground mt-1">Total Admins</p>
              </div>
            </div>
          </ChartCard>
        </div>
      </section>

      {/* Footer */}
      <div className="text-center py-6 text-xs text-muted-foreground border-t border-border">
        <p>Reports & Analytics Dashboard • UniVerse Management System</p>
        <p className="mt-1">Data refreshes automatically every 30 seconds</p>
      </div>
    </div>
  );
};
