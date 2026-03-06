import { PartyPopper, CalendarDays, LayoutDashboard, Users, Clock } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { EventDashboardStats, EventFunctionListItem } from "../../../types/eventManagement";

interface StatCardProps {
  title: string;
  value: number;
  icon: typeof PartyPopper;
  color?: string;
}

const StatCard = ({ title, value, icon: Icon, color = "text-violet-600" }: StatCardProps) => (
  <Card className="hover:shadow-lg transition-shadow duration-200">
    <CardContent className="p-6">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground font-medium">{title}</p>
          <h3 className="text-3xl font-bold text-foreground mt-2">{value}</h3>
        </div>
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg`}>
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
      <Card>
        <CardContent className="py-10 text-center text-muted-foreground">
          <div className="animate-pulse">Loading event dashboard...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard 
          title="Total Functions" 
          value={stats?.totalFunctions ?? 0} 
          icon={PartyPopper} 
        />
        <StatCard 
          title="Upcoming Events" 
          value={stats?.upcomingFunctions ?? 0} 
          icon={CalendarDays} 
        />
        <StatCard 
          title="Total Activities" 
          value={stats?.totalActivities ?? 0} 
          icon={LayoutDashboard} 
        />
        <StatCard 
          title="Volunteer Roles" 
          value={stats?.openVolunteerRoles ?? 0} 
          icon={Users} 
        />
        <StatCard 
          title="Pending Requests" 
          value={stats?.pendingMemberRequests ?? 0} 
          icon={Clock} 
        />
      </div>

      {/* Current Functions List */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PartyPopper className="text-violet-600" size={20} />
            Current Functions
          </CardTitle>
          <CardDescription>
            University programs like Christmas with sub-events and volunteer opportunities
          </CardDescription>
        </CardHeader>
        <CardContent>
          {functions.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                <PartyPopper className="text-muted-foreground" size={28} />
              </div>
              <p className="text-sm text-muted-foreground">No functions created yet.</p>
              <p className="text-xs text-muted-foreground mt-1">
                Create your first function to start managing events!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {functions.map((item) => (
                <div 
                  key={item.id} 
                  className="border border-border rounded-xl p-5 bg-card hover:shadow-md transition-shadow duration-200"
                >
                  <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div className="flex-1">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center flex-shrink-0">
                          <PartyPopper className="text-white" size={18} />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-foreground text-lg">
                            {item.name}
                          </h4>
                          <p className="text-sm text-muted-foreground mt-1">
                            {item.description || 'No description provided'}
                          </p>
                          <div className="flex flex-wrap gap-3 mt-3 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1.5">
                              <CalendarDays size={14} />
                              <span>{new Date(item.eventDate).toLocaleDateString()}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Clock size={14} />
                              <span>{new Date(item.eventDate).toLocaleTimeString()}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span>📍 {item.venue}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-row md:flex-col gap-2 items-start md:items-end">
                      <Badge 
                        variant={item.status === 'Upcoming' ? 'default' : 'secondary'}
                        className="bg-violet-100 text-violet-700 border border-violet-200"
                      >
                        {item.status}
                      </Badge>
                      <div className="text-xs text-muted-foreground whitespace-nowrap">
                        {item.activitiesCount} {item.activitiesCount === 1 ? 'activity' : 'activities'}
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
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Functions</p>
              <p className="font-bold text-lg text-foreground">{stats?.totalFunctions ?? 0}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Activities</p>
              <p className="font-bold text-lg text-foreground">{stats?.totalActivities ?? 0}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Volunteers</p>
              <p className="font-bold text-lg text-foreground">{stats?.openVolunteerRoles ?? 0}</p>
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
