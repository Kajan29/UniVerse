import { useState, useEffect } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Team, Player } from '../../types';
import api from '../../services/api';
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
  Target,
  CheckCircle,
  ClipboardList,
  History
} from 'lucide-react';

type TabType = 'dashboard' | 'teams' | 'players' | 'history';

function SportsDashboard() {
  const { user, logout, isClubLeader, isClubMember, getLeadershipClubs, getClubMemberships, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabType>('dashboard');
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(false);

  // Allow access for sports club members (any position) and admins
  if (!isClubMember('SportsClub') && !isAdmin()) {
    return <Navigate to="/profile" replace />;
  }

  // Determine if user is a leader (higher position)
  const isLeader = isClubLeader('SportsClub') || isAdmin();

  // Get the user's position in sports club
  const sportsClubMembership = isLeader
    ? getLeadershipClubs().find(c => c.clubType === 'SportsClub')
    : getClubMemberships().find(c => c.clubType === 'SportsClub');
  const position = sportsClubMembership?.positionDisplayName || sportsClubMembership?.position || 'Member';

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const fetchTeamsAndPlayers = async () => {
    setLoading(true);
    try {
      const [teamRes, playerRes] = await Promise.all([
        api.get<Team[]>('/teams'),
        api.get<Player[]>('/players'),
      ]);
      setTeams(teamRes.data);
      setPlayers(playerRes.data);
    } catch (err) {
      console.error('Failed to load sports data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'teams' || activeTab === 'players') {
      fetchTeamsAndPlayers();
    }
  }, [activeTab]);

  const approveTeam = async (id: number) => {
    await api.post(`/teams/${id}/approve`);
    fetchTeamsAndPlayers();
  };

  const approvePlayer = async (id: number) => {
    await api.post(`/players/${id}/approve`);
    fetchTeamsAndPlayers();
  };

  const stats = [
    { label: 'Active Teams', value: String(teams.length || '—'), icon: Users, trend: 'Total' },
    { label: 'Upcoming Matches', value: '8', icon: Timer, trend: 'This week' },
    { label: 'Total Athletes', value: String(players.length || '—'), icon: Target, trend: 'Total' },
    { label: 'Championships Won', value: '24', icon: Trophy, trend: '+3' },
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

  const sidebarItems: { key: TabType; label: string; icon: typeof Trophy }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: Home },
    { key: 'teams', label: 'Teams', icon: Users },
    { key: 'players', label: 'Players', icon: Target },
    { key: 'history', label: 'History', icon: History },
  ];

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

      <div className="flex">
        {/* Sidebar */}
        <aside className="w-64 min-h-[calc(100vh-72px)] bg-white border-r border-gray-200 p-4">
          <nav className="space-y-1">
            {sidebarItems.map((item) => (
              <button
                key={item.key}
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  activeTab === item.key
                    ? 'bg-orange-100 text-orange-800'
                    : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <item.icon className="h-5 w-5" />
                {item.label}
              </button>
            ))}
          </nav>

          <div className="mt-8 space-y-2">
            <Button variant="outline" size="sm" className="w-full justify-start" asChild>
              <Link to="/" className="flex items-center gap-2">
                <Home className="h-4 w-4" /> Back to Home
              </Link>
            </Button>
            <Button variant="outline" size="sm" className="w-full justify-start" asChild>
              <Link to="/profile" className="flex items-center gap-2">
                <Settings className="h-4 w-4" /> My Profile
              </Link>
            </Button>
            <Button variant="destructive" size="sm" className="w-full justify-start" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" /> Logout
            </Button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-8 max-w-6xl">
          {/* ========== DASHBOARD TAB ========== */}
          {activeTab === 'dashboard' && (
            <>
              {/* Welcome Banner */}
              <Card className="mb-8 bg-gradient-to-r from-orange-500 to-orange-600 border-none shadow-lg">
                <CardContent className="py-6">
                  <h2 className="text-2xl font-bold text-white mb-2">
                    Welcome back, {position} {user?.firstName}!
                  </h2>
                  <p className="text-orange-100">
                    {isLeader
                      ? 'Manage sports teams, approve players, schedule matches, and lead your athletes to victory.'
                      : 'View team standings, upcoming matches, and athlete stats.'}
                  </p>
                  {!isLeader && (
                    <p className="text-orange-200 text-sm mt-2">
                      (Read-only access — contact a club leader for admin actions)
                    </p>
                  )}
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

              {/* Upcoming Matches */}
              <Card className="shadow-sm">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>Upcoming Matches</CardTitle>
                      <CardDescription>Scheduled games and tournaments</CardDescription>
                    </div>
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
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {/* ========== TEAMS TAB ========== */}
          {activeTab === 'teams' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold">Teams Management</h2>
                  <p className="text-muted-foreground text-sm mt-1">
                    {isLeader ? 'View, approve and manage all teams' : 'View registered teams'}
                  </p>
                </div>
              </div>

              {loading ? (
                <div className="text-center py-12 text-muted-foreground">Loading teams...</div>
              ) : teams.length === 0 ? (
                <Card><CardContent className="py-12 text-center text-muted-foreground">No teams found.</CardContent></Card>
              ) : (
                <div className="space-y-4">
                  {teams.map((team) => (
                    <Card key={team.id} className="shadow-sm">
                      <CardContent className="py-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <div className="p-2 bg-orange-100 rounded-lg">
                              <Trophy className="h-5 w-5 text-orange-600" />
                            </div>
                            <div>
                              <p className="font-semibold">{team.name}</p>
                              <p className="text-sm text-muted-foreground">
                                Sport ID: {team.sportId} &middot; Points: {team.totalPoints} &middot; Players: {team.players?.length ?? 0}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <Badge className={team.isApproved ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                              {team.isApproved ? 'Approved' : 'Pending'}
                            </Badge>
                            {isLeader && !team.isApproved && (
                              <Button size="sm" onClick={() => approveTeam(team.id)} className="bg-green-600 hover:bg-green-700">
                                <CheckCircle className="h-4 w-4 mr-1" /> Approve
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ========== PLAYERS TAB ========== */}
          {activeTab === 'players' && (
            <div>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold">Players Management</h2>
                  <p className="text-muted-foreground text-sm mt-1">
                    {isLeader ? 'Approve players, update points, and manage athletes' : 'View registered players'}
                  </p>
                </div>
              </div>

              {loading ? (
                <div className="text-center py-12 text-muted-foreground">Loading players...</div>
              ) : players.length === 0 ? (
                <Card><CardContent className="py-12 text-center text-muted-foreground">No players found.</CardContent></Card>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-muted/50 text-left">
                        <th className="px-4 py-3 font-medium">Name</th>
                        <th className="px-4 py-3 font-medium">Role</th>
                        <th className="px-4 py-3 font-medium">Team ID</th>
                        <th className="px-4 py-3 font-medium">Points</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                        {isLeader && <th className="px-4 py-3 font-medium">Actions</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {players.map((player) => (
                        <tr key={player.id} className="hover:bg-muted/20">
                          <td className="px-4 py-3 font-medium">{player.fullName}</td>
                          <td className="px-4 py-3 text-muted-foreground">{player.role}</td>
                          <td className="px-4 py-3">{player.teamId}</td>
                          <td className="px-4 py-3 font-semibold text-orange-600">{player.points}</td>
                          <td className="px-4 py-3">
                            <Badge className={player.isApproved ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'}>
                              {player.isApproved ? 'Approved' : 'Pending'}
                            </Badge>
                          </td>
                          {isLeader && (
                            <td className="px-4 py-3">
                              {!player.isApproved && (
                                <Button size="sm" variant="outline" onClick={() => approvePlayer(player.id)}>
                                  <CheckCircle className="h-4 w-4 mr-1" /> Approve
                                </Button>
                              )}
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ========== HISTORY TAB ========== */}
          {activeTab === 'history' && (
            <div>
              <div className="mb-6">
                <h2 className="text-2xl font-bold">Past Year History</h2>
                <p className="text-muted-foreground text-sm mt-1">Records from the previous year</p>
              </div>
              <PastYearHistoryTab />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function PastYearHistoryTab() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const lastYear = new Date().getFullYear() - 1;
        const [playerRes, teamRes] = await Promise.all([
          api.get<Player[]>(`/players?year=${lastYear}`),
          api.get<Team[]>(`/teams?year=${lastYear}`),
        ]);
        setPlayers(playerRes.data);
        setTeams(teamRes.data);
      } catch (err) {
        console.error('Failed to load history:', err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) return <div className="text-center py-12 text-muted-foreground">Loading history...</div>;

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle>Teams ({new Date().getFullYear() - 1})</CardTitle>
        </CardHeader>
        <CardContent>
          {teams.length === 0 ? (
            <p className="text-muted-foreground text-center py-6">No team records found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50 text-left">
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Sport ID</th>
                    <th className="px-4 py-3 font-medium">Total Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {teams.map((t) => (
                    <tr key={t.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium">{t.name}</td>
                      <td className="px-4 py-3">{t.sportId}</td>
                      <td className="px-4 py-3 font-semibold text-orange-600">{t.totalPoints}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Players ({new Date().getFullYear() - 1})</CardTitle>
        </CardHeader>
        <CardContent>
          {players.length === 0 ? (
            <p className="text-muted-foreground text-center py-6">No player records found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/50 text-left">
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">Team ID</th>
                    <th className="px-4 py-3 font-medium">Points</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {players.map((p) => (
                    <tr key={p.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3 font-medium">{p.fullName}</td>
                      <td className="px-4 py-3">{p.role}</td>
                      <td className="px-4 py-3">{p.teamId}</td>
                      <td className="px-4 py-3 font-semibold text-orange-600">{p.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default SportsDashboard;
