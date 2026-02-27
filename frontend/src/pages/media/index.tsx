import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Camera, 
  Video, 
  Image, 
  Users, 
  Calendar,
  FileText,
  Settings,
  LogOut,
  Home,
  Bell,
  Plus,
  TrendingUp,
  Eye
} from 'lucide-react';

function MediaDashboard() {
  const { user, logout, isClubLeader, getLeadershipClubs, isAdmin } = useAuth();
  const navigate = useNavigate();

  // Only allow access if user is a media club leader
  if (!isClubLeader('MediaClub') && !isAdmin()) {
    return <Navigate to="/profile" replace />;
  }

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  // Get the user's position in media club
  const mediaClubMembership = getLeadershipClubs().find(c => c.clubType === 'MediaClub');
  const position = mediaClubMembership?.positionDisplayName || 'Leader';

  const stats = [
    { label: 'Total Posts', value: '156', icon: FileText, trend: '+12%' },
    { label: 'Gallery Items', value: '324', icon: Image, trend: '+8%' },
    { label: 'Videos', value: '42', icon: Video, trend: '+15%' },
    { label: 'Team Members', value: '18', icon: Users, trend: '+2' },
  ];

  const quickActions = [
    { label: 'New Post', icon: Plus, href: '/media/posts/new', color: 'bg-blue-500' },
    { label: 'Upload Media', icon: Camera, href: '/media/upload', color: 'bg-green-500' },
    { label: 'Schedule', icon: Calendar, href: '/media/schedule', color: 'bg-purple-500' },
    { label: 'Settings', icon: Settings, href: '/media/settings', color: 'bg-gray-500' },
  ];

  const recentActivities = [
    { action: 'New gallery album created', time: '2 hours ago', user: 'Sarah M.' },
    { action: 'Video "Sports Day 2026" published', time: '5 hours ago', user: 'John D.' },
    { action: 'Photography workshop scheduled', time: '1 day ago', user: 'Admin' },
    { action: 'New team member added', time: '2 days ago', user: 'You' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-900 to-blue-800 shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <Camera className="h-8 w-8 text-blue-300" />
            <div>
              <h1 className="text-xl font-bold text-white">Media Dashboard</h1>
              <p className="text-blue-200 text-sm">Media Club Management</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="sm" className="text-white/80 hover:text-white hover:bg-white/10">
              <Bell className="h-5 w-5" />
            </Button>
            <div className="text-right hidden sm:block">
              <div className="text-white font-medium">{user?.firstName} {user?.lastName}</div>
              <Badge variant="secondary" className="bg-blue-700/50 text-blue-100">
                {position}
              </Badge>
            </div>
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-semibold text-sm">
              {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Banner */}
        <Card className="mb-8 bg-gradient-to-r from-blue-500 to-blue-600 border-none shadow-lg">
          <CardContent className="py-6">
            <h2 className="text-2xl font-bold text-white mb-2">
              Welcome back, {position} {user?.firstName}! 📸
            </h2>
            <p className="text-blue-100">
              Manage media content, oversee publications, and lead your creative team.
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
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <stat.icon className="h-5 w-5 text-blue-600" />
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

          {/* Recent Activity */}
          <Card className="lg:col-span-2 shadow-sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Recent Activity</CardTitle>
                  <CardDescription>Latest updates from your team</CardDescription>
                </div>
                <Button variant="outline" size="sm">
                  View All
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentActivities.map((activity, index) => (
                  <div key={index} className="flex items-start gap-3 pb-4 border-b last:border-0 last:pb-0">
                    <div className="w-2 h-2 mt-2 rounded-full bg-blue-500" />
                    <div className="flex-1">
                      <p className="font-medium">{activity.action}</p>
                      <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                        <span>{activity.user}</span>
                        <span>•</span>
                        <span>{activity.time}</span>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm">
                      <Eye className="h-4 w-4" />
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

export default MediaDashboard;
