import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { 
  LogOut, 
  Mail, 
  User as UserIcon, 
  Shield, 
  Users, 
  Award,
  ArrowLeft,
  Settings,
  LayoutDashboard
} from 'lucide-react';

const clubTypeColors: Record<string, string> = {
  MediaClub: 'bg-blue-100 text-blue-800 border-blue-200',
  SportsClub: 'bg-orange-100 text-orange-800 border-orange-200',
  EventManagement: 'bg-purple-100 text-purple-800 border-purple-200',
};

const positionColors: Record<string, string> = {
  President: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  VicePresident: 'bg-amber-100 text-amber-800 border-amber-200',
  Secretary: 'bg-green-100 text-green-800 border-green-200',
  Treasurer: 'bg-teal-100 text-teal-800 border-teal-200',
  Member: 'bg-gray-100 text-gray-800 border-gray-200',
};

function Profile() {
  const { user, logout, getLeadershipClubs, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  // Get welcome message based on role
  const getWelcomeMessage = () => {
    if (isAdmin()) {
      return `Welcome back, Administrator ${user?.firstName}!`;
    }
    
    const leadershipClubs = getLeadershipClubs();
    if (leadershipClubs.length > 0) {
      const primaryClub = leadershipClubs[0];
      return `Welcome back, ${primaryClub.positionDisplayName} ${user?.firstName}!`;
    }
    
    if (user?.clubMemberships && user.clubMemberships.length > 0) {
      return `Welcome back, Club Member ${user?.firstName}!`;
    }
    
    return `Welcome back, ${user?.firstName}!`;
  };

  // Get dashboard link based on leadership roles
  const getDashboardLink = () => {
    if (isAdmin()) return "/admin/dashboard";
    const leadershipClubs = getLeadershipClubs();
    if (leadershipClubs.length === 0) return null;
    if (leadershipClubs.some(c => c.clubType === "EventManagement")) return "/events-dashboard";
    if (leadershipClubs.some(c => c.clubType === "SportsClub")) return "/sports-dashboard";
    if (leadershipClubs.some(c => c.clubType === "MediaClub")) return "/media-dashboard";
    return null;
  };

  const dashboardLink = getDashboardLink();

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      
      <main className="pt-24 pb-16">
        <div className="container mx-auto px-4 max-w-4xl">
          {/* Back Button */}
          <Button variant="ghost" size="sm" className="mb-6" asChild>
            <Link to="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
          </Button>

          {/* Welcome Banner */}
          <Card className="mb-8 bg-gradient-to-r from-primary to-primary/80 text-primary-foreground border-none shadow-lg">
            <CardContent className="flex items-center gap-6 py-8">
              <Avatar className="h-20 w-20 border-4 border-white/30">
                <AvatarFallback className="bg-white/20 text-primary-foreground text-2xl font-bold">
                  {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <h1 className="text-2xl md:text-3xl font-bold mb-2">{getWelcomeMessage()}</h1>
                <p className="text-primary-foreground/80">
                  {user?.email}
                </p>
              </div>
            </CardContent>
          </Card>

          <div className="grid md:grid-cols-2 gap-6">
            {/* User Information */}
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserIcon className="h-5 w-5 text-primary" />
                  Personal Information
                </CardTitle>
                <CardDescription>Your account details</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <UserIcon className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Full Name</p>
                    <p className="font-medium">{user?.firstName} {user?.lastName}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <Mail className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-medium">{user?.email}</p>
                  </div>
                </div>
                {user?.username && (
                  <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                    <UserIcon className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <p className="text-sm text-muted-foreground">Username</p>
                      <p className="font-medium">@{user.username}</p>
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                  <Shield className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Account Type</p>
                    <Badge variant="outline" className="mt-1">
                      {user?.userType === 'Admin' ? 'Administrator' : 'Student'}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Club Memberships */}
            <Card className="shadow-sm">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  Club Memberships
                </CardTitle>
                <CardDescription>Your club affiliations and positions</CardDescription>
              </CardHeader>
              <CardContent>
                {user?.clubMemberships && user.clubMemberships.length > 0 ? (
                  <div className="space-y-3">
                    {user.clubMemberships.map((membership, index) => (
                      <div 
                        key={index} 
                        className={`p-4 rounded-lg border ${membership.isLeadership ? 'bg-primary/5 border-primary/20' : 'bg-muted/50 border-muted'}`}
                      >
                        <div className="flex items-start justify-between">
                          <div>
                            <Badge className={clubTypeColors[membership.clubType] || 'bg-gray-100'}>
                              {membership.clubDisplayName}
                            </Badge>
                            <div className="mt-2 flex items-center gap-2">
                              {membership.isLeadership && (
                                <Award className="h-4 w-4 text-yellow-600" />
                              )}
                              <Badge variant="outline" className={positionColors[membership.position] || ''}>
                                {membership.positionDisplayName}
                              </Badge>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="h-12 w-12 mx-auto mb-3 opacity-50" />
                    <p>No club memberships yet</p>
                    <p className="text-sm mt-1">Join a club to get started!</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Action Buttons */}
          <Card className="mt-6 shadow-sm">
            <CardContent className="flex flex-wrap gap-4 py-6">
              {dashboardLink && (
                <Button asChild className="flex items-center gap-2">
                  <Link to={dashboardLink}>
                    <LayoutDashboard className="h-4 w-4" />
                    Go to Dashboard
                  </Link>
                </Button>
              )}
              <Button variant="outline" asChild className="flex items-center gap-2">
                <Link to="/settings">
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
            </CardContent>
          </Card>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export default Profile;
