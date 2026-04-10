import { PartyPopper, CalendarDays, LayoutDashboard, Users, Clock, Image, Star, UserCheck } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import type { EventDashboardStats, EventFunctionListItem } from "../../../types/eventManagement";

interface StatCardProps {
  title: string;
  value: number;
  icon: typeof PartyPopper;
  color?: string;
  gradient?: string;
}

const StatCard = ({ title, value, icon: Icon, gradient = "from-violet-500 to-purple-600" }: StatCardProps) => (
  <Card className="hover:shadow-lg transition-shadow duration-200">
    <CardContent className="p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground font-medium">{title}</p>
          <h3 className="text-3xl font-bold text-foreground mt-2">{value}</h3>
        </div>
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg`}>
          <Icon className="text-white" size={24} />
        </div>
      </div>
    </CardContent>
  </Card>
);

interface DashboardOverviewProps {
  stats: EventDashboardStats | null;
  functions: EventFunctionListItem[];
  loading: boolean;
}

export const DashboardOverview = ({ stats, functions, loading }: DashboardOverviewProps) => {
  if (loading) {
    return (
      <div className="space-y-6">
        {/* Stat cards grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-8 w-12" />
                  </div>
                  <Skeleton className="w-12 h-12 rounded-xl flex-shrink-0" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        {/* Events list card */}
        <Card>
          <CardHeader>
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-4 p-3 rounded-lg border">
                <Skeleton className="w-1 h-12 rounded-full flex-shrink-0" />
                <div className="flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-2/3" />
                  <div className="flex gap-2">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                </div>
                <Skeleton className="h-6 w-16 rounded-full flex-shrink-0" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    );
  }

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Open': return 'bg-green-100 text-green-700 border-green-200';
      case 'Planning': return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'Closed': return 'bg-gray-100 text-gray-700 border-gray-200';
      case 'Completed': return 'bg-violet-100 text-violet-700 border-violet-200';
      case 'Cancelled': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'Academic': return 'bg-blue-500';
      case 'Cultural': return 'bg-pink-500';
      case 'Sports': return 'bg-green-500';
      case 'Club': return 'bg-violet-500';
      case 'Workshops': return 'bg-amber-500';
      case 'Social': return 'bg-teal-500';
      case 'Career': return 'bg-indigo-500';
      default: return 'bg-gray-500';
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Events"
          value={stats?.totalFunctions ?? 0}
          icon={PartyPopper}
          gradient="from-violet-500 to-purple-600"
        />
        <StatCard
          title="Upcoming Events"
          value={stats?.upcomingFunctions ?? 0}
          icon={CalendarDays}
          gradient="from-blue-500 to-cyan-600"
        />
        <StatCard
          title="Total Registrations"
          value={stats?.totalRegistrations ?? 0}
          icon={UserCheck}
          gradient="from-green-500 to-emerald-600"
        />
        <StatCard
          title="Pending Requests"
          value={stats?.pendingMemberRequests ?? 0}
          icon={Clock}
          gradient="from-amber-500 to-orange-600"
        />
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Activities"
          value={stats?.totalActivities ?? 0}
          icon={LayoutDashboard}
          gradient="from-indigo-500 to-blue-600"
        />
        <StatCard
          title="Volunteer Roles"
          value={stats?.openVolunteerRoles ?? 0}
          icon={Users}
          gradient="from-teal-500 to-cyan-600"
        />
        <StatCard
          title="Featured Events"
          value={stats?.featuredEvents ?? 0}
          icon={Star}
          gradient="from-yellow-500 to-amber-600"
        />
      </div>

      {/* Current Functions List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PartyPopper className="text-violet-600" size={20} />
            All Events
          </CardTitle>
          <CardDescription>
            Manage your university events with activities and registrations
          </CardDescription>
        </CardHeader>
        <CardContent>
          {functions.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                <PartyPopper className="text-muted-foreground" size={28} />
              </div>
              <p className="text-sm text-muted-foreground">No events created yet.</p>
              <p className="text-xs text-muted-foreground mt-1">
                Create your first event to start managing registrations!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {functions.map((item) => (
                <div
                  key={item.id}
                  className="border border-border rounded-xl overflow-hidden bg-card hover:shadow-md transition-shadow duration-200"
                >
                  <div className="flex flex-col md:flex-row">
                    {/* Image */}
                    <div className="md:w-48 h-32 md:h-auto bg-muted relative flex-shrink-0">
                      {item.thumbnailUrl || item.imageUrl ? (
                        <img
                          src={item.thumbnailUrl || item.imageUrl}
                          alt={item.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-violet-100 to-purple-100">
                          <Image className="text-violet-400" size={32} />
                        </div>
                      )}
                      {item.isFeatured && (
                        <div className="absolute top-2 left-2 bg-yellow-500 text-white text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Star size={10} /> Featured
                        </div>
                      )}
                      <div className={`absolute top-2 right-2 w-3 h-3 rounded-full ${getCategoryColor(item.category)}`} title={item.category} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 p-5">
                      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-semibold text-foreground text-lg">{item.name}</h4>
                            <Badge className={getStatusColor(item.status)}>{item.status}</Badge>
                            <Badge variant="outline" className="text-xs">{item.category}</Badge>
                          </div>

                          {item.description && (
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{item.description}</p>
                          )}

                          <div className="flex flex-wrap gap-4 mt-3 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1.5">
                              <CalendarDays size={14} />
                              <span>{formatDate(item.eventDate)}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Clock size={14} />
                              <span>{formatTime(item.eventDate)}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span>📍 {item.venue}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-row md:flex-col gap-2 items-start md:items-end text-sm">
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <LayoutDashboard size={14} />
                            <span>{item.activitiesCount} activities</span>
                          </div>
                          {item.registrationRequired && (
                            <div className="flex items-center gap-1 text-muted-foreground">
                              <Users size={14} />
                              <span>
                                {item.currentAttendees}/{item.maxAttendees === 0 ? '∞' : item.maxAttendees}
                              </span>
                            </div>
                          )}
                          {!item.isPublic && (
                            <Badge variant="outline" className="text-xs">Private</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Stats Summary */}
      <Card className="bg-gradient-to-br from-violet-50 to-purple-50 border-violet-200">
        <CardContent className="p-6">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-violet-600 to-purple-700 flex items-center justify-center">
              <LayoutDashboard className="text-white" size={20} />
            </div>
            <h3 className="font-semibold text-foreground">Quick Overview</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Events</p>
              <p className="font-bold text-lg text-foreground">{stats?.totalFunctions ?? 0}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Upcoming</p>
              <p className="font-bold text-lg text-foreground">{stats?.upcomingFunctions ?? 0}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Activities</p>
              <p className="font-bold text-lg text-foreground">{stats?.totalActivities ?? 0}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Registrations</p>
              <p className="font-bold text-lg text-foreground">{stats?.totalRegistrations ?? 0}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Pending</p>
              <p className="font-bold text-lg text-foreground">{stats?.pendingMemberRequests ?? 0}</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
