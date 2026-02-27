import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  PartyPopper, 
  Users, 
  Calendar,
  MapPin,
  Settings,
  LogOut,
  Home,
  Bell,
  Plus,
  TrendingUp,
  Clock,
  Ticket,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

function EventsDashboard() {
  const { user, logout, isClubLeader, getLeadershipClubs, isAdmin } = useAuth();
  const navigate = useNavigate();

  // Only allow access if user is an event management leader
  if (!isClubLeader('EventManagement') && !isAdmin()) {
    return <Navigate to="/profile" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  // Get the user's position in event management
  const eventMembership = getLeadershipClubs().find(c => c.clubType === 'EventManagement');
  const position = eventMembership?.positionDisplayName || 'Leader';

  const stats = [
    { label: 'Active Events', value: '5', icon: PartyPopper, trend: '+1' },
    { label: 'Registrations', value: '1,248', icon: Ticket, trend: '+156' },
    { label: 'Upcoming', value: '12', icon: Calendar, trend: 'This month' },
    { label: 'Team Members', value: '24', icon: Users, trend: '+4' },
  ];

  const quickActions = [
    { label: 'Create Event', icon: Plus, href: '/events-manage/create', color: 'bg-purple-500' },
    { label: 'Manage Schedule', icon: Calendar, href: '/events-manage/schedule', color: 'bg-blue-500' },
    { label: 'View Registrations', icon: Ticket, href: '/events-manage/registrations', color: 'bg-green-500' },
    { label: 'Team Settings', icon: Settings, href: '/events-manage/settings', color: 'bg-gray-500' },
  ];

  const upcomingEvents = [
    { 
      name: 'Annual Tech Fest 2026', 
      date: 'Mar 15-17, 2026', 
      venue: 'Main Auditorium',
      registrations: 450,
      status: 'active',
      category: 'Festival'
    },
    { 
      name: 'Cultural Night', 
      date: 'Mar 20, 2026', 
      venue: 'Open Air Theater',
      registrations: 280,
      status: 'active',
      category: 'Cultural'
    },
    { 
      name: 'Career Fair', 
      date: 'Mar 25, 2026', 
      venue: 'Exhibition Hall',
      registrations: 520,
      status: 'planning',
      category: 'Professional'
    },
    { 
      name: 'Sports Day', 
      date: 'Apr 5, 2026', 
      venue: 'Sports Complex',
      registrations: 0,
      status: 'upcoming',
      category: 'Sports'
    },
  ];

  const categoryColors: Record<string, string> = {
    Festival: 'bg-purple-100 text-purple-800',
    Cultural: 'bg-pink-100 text-pink-800',
    Professional: 'bg-blue-100 text-blue-800',
    Sports: 'bg-orange-100 text-orange-800',
  };

  const statusIcons: Record<string, { icon: typeof CheckCircle2; color: string }> = {
    active: { icon: CheckCircle2, color: 'text-green-500' },
    planning: { icon: Clock, color: 'text-yellow-500' },
    upcoming: { icon: AlertCircle, color: 'text-blue-500' },
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-purple-900 to-purple-800 shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <PartyPopper className="h-8 w-8 text-purple-300" />
            <div>
              <h1 className="text-xl font-bold text-white">Events Dashboard</h1>
              <p className="text-purple-200 text-sm">Event Management</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" className="text-white/80 hover:text-white hover:bg-white/10">
              <Bell className="h-5 w-5" />
            </Button>
            <div className="text-right hidden sm:block">
              <div className="text-white font-medium">{user?.firstName} {user?.lastName}</div>
              <Badge variant="secondary" className="bg-purple-700/50 text-purple-100">
                {position}
              </Badge>
            </div>
            <div className="w-10 h-10 rounded-xl bg-purple-600 flex items-center justify-center text-white font-semibold text-sm">
              {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Banner */}
        <Card className="mb-8 bg-gradient-to-r from-purple-500 to-purple-600 border-none shadow-lg">
          <CardContent className="py-6">
            <h2 className="text-2xl font-bold text-white mb-2">
              Welcome back, {position} {user?.firstName}! 🎉
            </h2>
            <p className="text-purple-100">
              Plan amazing events, manage registrations, and create unforgettable experiences.
            </p>
          </CardContent>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map((stat) => (
            <Card key={stat.label} className="shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                    <p className="text-2xl font-bold mt-1">{stat.value}</p>
                  </div>
                  <div className="p-2 bg-purple-100 rounded-lg">
                    <stat.icon className="h-5 w-5 text-purple-600" />
                  </div>
                </div>
                <div className="mt-2 flex items-center text-sm text-green-600">
                  <TrendingUp className="h-4 w-4 mr-1" />
                  {stat.trend}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Quick Actions */}
          <Card className="lg:col-span-1 shadow-sm">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common tasks and shortcuts</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {quickActions.map((action) => (
                <Link
                  key={action.label}
                  to={action.href}
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className={`p-2 rounded-lg ${action.color} text-white`}>
                    <action.icon className="h-4 w-4" />
                  </div>
                  <span className="font-medium">{action.label}</span>
                </Link>
              ))}
            </CardContent>
          </Card>

          {/* Upcoming Events */}
          <Card className="lg:col-span-2 shadow-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Upcoming Events</CardTitle>
                  <CardDescription>Events you're managing</CardDescription>
                </div>
                <Button variant="outline" size="sm">
                  View All
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {upcomingEvents.map((event, index) => {
                  const StatusIcon = statusIcons[event.status]?.icon || Clock;
                  const statusColor = statusIcons[event.status]?.color || 'text-gray-500';
                  
                  return (
                    <div key={index} className="flex items-start gap-4 p-4 bg-muted/30 rounded-lg">
                      <div className={`mt-1 ${statusColor}`}>
                        <StatusIcon className="h-5 w-5" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="font-medium">{event.name}</h4>
                          <Badge className={categoryColors[event.category] || 'bg-gray-100'} variant="secondary">
                            {event.category}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {event.date}
                          </span>
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {event.venue}
                          </span>
                          <span className="flex items-center gap-1">
                            <Ticket className="h-3 w-3" />
                            {event.registrations} registered
                          </span>
                        </div>
                      </div>
                      <Button variant="outline" size="sm">
                        Manage
                      </Button>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Bottom Actions */}
        <div className="mt-8 flex flex-wrap gap-4">
          <Button variant="outline" asChild>
            <Link to="/" className="flex items-center gap-2">
              <Home className="h-4 w-4" />
              Back to Home
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/profile" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              My Profile
            </Link>
          </Button>
          <Button variant="outline" asChild>
            <Link to="/events-manage/settings" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Settings
            </Link>
          </Button>
          <Button 
            variant="destructive" 
            onClick={handleLogout}
            className="flex items-center gap-2 ml-auto"
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </main>
    </div>
  );
}

export default EventsDashboard;
