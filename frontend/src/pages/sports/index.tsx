import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Trophy, 
  Users, 
  Calendar,
  MapPin,
  Settings,
  LogOut,
  Home,
  Bell,
  Plus,
  TrendingUp,
  Medal,
  Timer,
  Target
} from 'lucide-react';

function SportsDashboard() {
  const { user, logout, isClubLeader, getLeadershipClubs, isAdmin } = useAuth();
  const navigate = useNavigate();

  // Only allow access if user is a sports club leader
  if (!isClubLeader('SportsClub') && !isAdmin()) {
    return <Navigate to="/profile" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  // Get the user's position in sports club
  const sportsClubMembership = getLeadershipClubs().find(c => c.clubType === 'SportsClub');
  const position = sportsClubMembership?.positionDisplayName || 'Leader';

  const stats = [
    { label: 'Active Teams', value: '12', icon: Users, trend: '+2' },
    { label: 'Upcoming Matches', value: '8', icon: Timer, trend: 'This week' },
    { label: 'Total Athletes', value: '156', icon: Target, trend: '+15' },
    { label: 'Championships Won', value: '24', icon: Trophy, trend: '+3' },
  ];

  const quickActions = [
    { label: 'Schedule Match', icon: Calendar, href: '/sports/matches/new', color: 'bg-orange-500' },
    { label: 'Add Team', icon: Plus, href: '/sports/teams/new', color: 'bg-green-500' },
    { label: 'View Results', icon: Medal, href: '/sports/results', color: 'bg-purple-500' },
    { label: 'Manage Venues', icon: MapPin, href: '/sports/venues', color: 'bg-blue-500' },
  ];

  const upcomingMatches = [
    { sport: 'Football', team1: 'Engineering', team2: 'Science', date: 'Feb 28, 2026', venue: 'Main Ground' },
    { sport: 'Basketball', team1: 'Arts', team2: 'Commerce', date: 'Mar 1, 2026', venue: 'Indoor Court' },
    { sport: 'Cricket', team1: 'IT', team2: 'Management', date: 'Mar 3, 2026', venue: 'Cricket Ground' },
    { sport: 'Volleyball', team1: 'Law', team2: 'Medicine', date: 'Mar 5, 2026', venue: 'Sports Hall' },
  ];

  const sportColors: Record<string, string> = {
    Football: 'bg-green-100 text-green-800',
    Basketball: 'bg-orange-100 text-orange-800',
    Cricket: 'bg-blue-100 text-blue-800',
    Volleyball: 'bg-purple-100 text-purple-800',
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-orange-900 to-orange-800 shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Trophy className="h-8 w-8 text-orange-300" />
            <div>
              <h1 className="text-xl font-bold text-white">Sports Dashboard</h1>
              <p className="text-orange-200 text-sm">Sports Club Management</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" className="text-white/80 hover:text-white hover:bg-white/10">
              <Bell className="h-5 w-5" />
            </Button>
            <div className="text-right hidden sm:block">
              <div className="text-white font-medium">{user?.firstName} {user?.lastName}</div>
              <Badge variant="secondary" className="bg-orange-700/50 text-orange-100">
                {position}
              </Badge>
            </div>
            <div className="w-10 h-10 rounded-xl bg-orange-600 flex items-center justify-center text-white font-semibold text-sm">
              {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Banner */}
        <Card className="mb-8 bg-gradient-to-r from-orange-500 to-orange-600 border-none shadow-lg">
          <CardContent className="py-6">
            <h2 className="text-2xl font-bold text-white mb-2">
              Welcome back, {position} {user?.firstName}! 🏆
            </h2>
            <p className="text-orange-100">
              Manage sports teams, schedule matches, and lead your athletes to victory.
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
                  <div className="p-2 bg-orange-100 rounded-lg">
                    <stat.icon className="h-5 w-5 text-orange-600" />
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

          {/* Upcoming Matches */}
          <Card className="lg:col-span-2 shadow-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Upcoming Matches</CardTitle>
                  <CardDescription>Scheduled games and tournaments</CardDescription>
                </div>
                <Button variant="outline" size="sm">
                  View All
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {upcomingMatches.map((match, index) => (
                  <div key={index} className="flex items-center gap-4 p-4 bg-muted/30 rounded-lg">
                    <Badge className={sportColors[match.sport] || 'bg-gray-100'}>
                      {match.sport}
                    </Badge>
                    <div className="flex-1">
                      <p className="font-medium">
                        {match.team1} <span className="text-muted-foreground">vs</span> {match.team2}
                      </p>
                      <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {match.date}
                        </span>
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {match.venue}
                        </span>
                      </div>
                    </div>
                    <Button variant="outline" size="sm">
                      Details
                    </Button>
                  </div>
                ))}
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
            <Link to="/sports/settings" className="flex items-center gap-2">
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

export default SportsDashboard;
