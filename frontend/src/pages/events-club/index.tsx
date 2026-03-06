import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import eventManagementService from '../../services/eventManagementService';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  CalendarDays,
  Users,
  LayoutDashboard,
  PartyPopper,
  LogOut,
  Home,
  Plus,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  UserPlus,
} from 'lucide-react';
import type {
  EventDashboardStats,
  EventFunctionListItem,
  EventClubMember,
  EventMemberRequest,
  EventUserSearchItem,
  CreateEventActivityPayload,
} from '../../types/eventManagement';

type TabKey = 'dashboard' | 'members' | 'events';

const positionOptions = ['Member', 'Secretary', 'Treasurer', 'VicePresident', 'President'];

function EventsDashboard() {
  const { user, logout, isClubLeader, getLeadershipClubs, isAdmin } = useAuth();
  const navigate = useNavigate();

  if (!isClubLeader('EventManagement') && !isAdmin()) {
    return <Navigate to="/dashboard" replace />;
  }

  const [activeTab, setActiveTab] = useState<TabKey>('dashboard');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  const [stats, setStats] = useState<EventDashboardStats | null>(null);
  const [functions, setFunctions] = useState<EventFunctionListItem[]>([]);
  const [members, setMembers] = useState<EventClubMember[]>([]);
  const [pendingRequests, setPendingRequests] = useState<EventMemberRequest[]>([]);

  const [memberQuery, setMemberQuery] = useState('');
  const [searchResults, setSearchResults] = useState<EventUserSearchItem[]>([]);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [requestedPosition, setRequestedPosition] = useState('Member');
  const [requestReason, setRequestReason] = useState('');

  const [functionName, setFunctionName] = useState('');
  const [functionDescription, setFunctionDescription] = useState('');
  const [functionDate, setFunctionDate] = useState('');
  const [functionVenue, setFunctionVenue] = useState('');

  const [activityName, setActivityName] = useState('');
  const [activityCategory, setActivityCategory] = useState('');
  const [activityDescription, setActivityDescription] = useState('');
  const [activityStart, setActivityStart] = useState('');
  const [activityEnd, setActivityEnd] = useState('');
  const [volunteerRole, setVolunteerRole] = useState('');
  const [volunteerNotes, setVolunteerNotes] = useState('');
  const [volunteerCount, setVolunteerCount] = useState('1');

  const [activitiesDraft, setActivitiesDraft] = useState<CreateEventActivityPayload[]>([]);

  const eventMembership = getLeadershipClubs().find(c => c.clubType === 'EventManagement');
  const position = eventMembership?.positionDisplayName || 'Leader';

  const tabItems: { key: TabKey; label: string; icon: typeof LayoutDashboard }[] = [
    { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { key: 'members', label: 'Member Management', icon: Users },
    { key: 'events', label: 'Event Management', icon: PartyPopper },
  ];

  const selectedUser = useMemo(
    () => searchResults.find(r => r.userId === selectedUserId) || null,
    [searchResults, selectedUserId]
  );

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashboardData, functionData, memberData, requestData] = await Promise.all([
        eventManagementService.getDashboardStats(),
        eventManagementService.getFunctions(),
        eventManagementService.getMembers(),
        eventManagementService.getPendingMemberRequests(),
      ]);

      setStats(dashboardData);
      setFunctions(functionData);
      setMembers(memberData);
      setPendingRequests(requestData);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load event dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const searchMembers = async () => {
    try {
      const data = await eventManagementService.searchUsers(memberQuery);
      setSearchResults(data);
      if (data.length > 0 && !selectedUserId) {
        setSelectedUserId(data[0].userId);
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to search users.');
    }
  };

  const submitMemberRequest = async () => {
    if (!selectedUserId) return;

    try {
      await eventManagementService.createMemberRequest({
        userId: selectedUserId,
        requestedPosition,
        reason: requestReason,
      });

      setRequestReason('');
      setSelectedUserId(null);
      await loadAll();
      if (memberQuery.trim()) {
        await searchMembers();
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create member request.');
    }
  };

  const reviewRequest = async (requestId: number, approve: boolean) => {
    try {
      await eventManagementService.reviewMemberRequest(requestId, approve);
      await loadAll();
      if (memberQuery.trim()) {
        await searchMembers();
      }
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to review member request.');
    }
  };

  const addActivityDraft = () => {
    if (!activityName || !activityCategory || !activityStart || !activityEnd) {
      setError('Activity name, category, start, and end time are required.');
      return;
    }

    const volunteers = volunteerRole
      ? [
          {
            roleName: volunteerRole,
            notes: volunteerNotes,
            neededCount: Math.max(1, Number(volunteerCount || 1)),
          },
        ]
      : [];

    setActivitiesDraft(prev => [
      ...prev,
      {
        name: activityName,
        category: activityCategory,
        description: activityDescription,
        startTime: new Date(activityStart).toISOString(),
        endTime: new Date(activityEnd).toISOString(),
        volunteerOpportunities: volunteers,
      },
    ]);

    setActivityName('');
    setActivityCategory('');
    setActivityDescription('');
    setActivityStart('');
    setActivityEnd('');
    setVolunteerRole('');
    setVolunteerNotes('');
    setVolunteerCount('1');
    setError('');
  };

  const createFunction = async () => {
    if (!functionName || !functionDate || !functionVenue) {
      setError('Function name, date, and venue are required.');
      return;
    }

    try {
      await eventManagementService.createFunction({
        name: functionName,
        description: functionDescription,
        eventDate: new Date(functionDate).toISOString(),
        venue: functionVenue,
        activities: activitiesDraft,
      });

      setFunctionName('');
      setFunctionDescription('');
      setFunctionDate('');
      setFunctionVenue('');
      setActivitiesDraft([]);
      await loadAll();
      setActiveTab('dashboard');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to create event function.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100">
      <header className="bg-gradient-to-r from-violet-900 to-indigo-900 shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <PartyPopper className="h-8 w-8 text-violet-200" />
            <div>
              <h1 className="text-xl font-bold text-white">Event Management Dashboard</h1>
              <p className="text-violet-200 text-sm">Leadership Operations Panel</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right hidden sm:block">
              <div className="text-white font-medium">{user?.firstName} {user?.lastName}</div>
              <Badge variant="secondary" className="bg-violet-700/50 text-violet-100">
                {position}
              </Badge>
            </div>
            <div className="w-10 h-10 rounded-xl bg-violet-600 flex items-center justify-center text-white font-semibold text-sm">
              {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {error && (
          <div className="mb-4 rounded-lg border border-red-300 bg-red-50 text-red-700 px-4 py-3">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[250px_1fr] gap-6">
          <aside className="bg-white rounded-2xl shadow-sm p-4 h-fit">
            <nav className="space-y-2">
              {tabItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    onClick={() => setActiveTab(item.key)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                      active
                        ? 'bg-violet-600 text-white'
                        : 'text-slate-700 hover:bg-violet-50 hover:text-violet-700'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="font-medium text-sm">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-6 space-y-2">
              <Button variant="outline" className="w-full justify-start" asChild>
                <Link to="/dashboard" className="flex items-center gap-2">
                  <Home className="h-4 w-4" />
                  Main Dashboard
                </Link>
              </Button>
              <Button variant="outline" className="w-full justify-start" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-2" />
                Logout
              </Button>
            </div>
          </aside>

          <section className="space-y-6">
            {loading ? (
              <Card>
                <CardContent className="py-10 text-center text-slate-500">Loading dashboard...</CardContent>
              </Card>
            ) : (
              <>
                {activeTab === 'dashboard' && (
                  <>
                    <div className="grid grid-cols-2 xl:grid-cols-5 gap-4">
                      <StatCard title="Functions" value={stats?.totalFunctions ?? 0} icon={PartyPopper} />
                      <StatCard title="Upcoming" value={stats?.upcomingFunctions ?? 0} icon={CalendarDays} />
                      <StatCard title="Activities" value={stats?.totalActivities ?? 0} icon={LayoutDashboard} />
                      <StatCard title="Volunteer Roles" value={stats?.openVolunteerRoles ?? 0} icon={Users} />
                      <StatCard title="Pending Members" value={stats?.pendingMemberRequests ?? 0} icon={Clock} />
                    </div>

                    <Card>
                      <CardHeader>
                        <CardTitle>Current Event Functions</CardTitle>
                        <CardDescription>Functions like Christmas with sub-events and volunteers</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {functions.length === 0 && (
                          <div className="text-sm text-slate-500">No functions created yet.</div>
                        )}
                        {functions.map((item) => (
                          <div key={item.id} className="border rounded-lg p-4 bg-slate-50">
                            <div className="flex justify-between items-start gap-3">
                              <div>
                                <h4 className="font-semibold text-slate-900">{item.name}</h4>
                                <p className="text-sm text-slate-600 mt-1">{item.description || 'No description'}</p>
                                <div className="text-sm text-slate-500 mt-2">
                                  {new Date(item.eventDate).toLocaleString()} | {item.venue}
                                </div>
                              </div>
                              <div className="text-right">
                                <Badge variant="secondary">{item.status}</Badge>
                                <div className="text-xs text-slate-500 mt-2">{item.activitiesCount} activities</div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </CardContent>
                    </Card>
                  </>
                )}

                {activeTab === 'members' && (
                  <>
                    <Card>
                      <CardHeader>
                        <CardTitle>Add New Member Request</CardTitle>
                        <CardDescription>Search users and send request to join Event Management club</CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-2">
                          <input
                            value={memberQuery}
                            onChange={(e) => setMemberQuery(e.target.value)}
                            placeholder="Search by name, email, username or student id"
                            className="h-10 border rounded-lg px-3"
                          />
                          <Button onClick={searchMembers}>
                            <Search className="h-4 w-4 mr-2" />
                            Search Users
                          </Button>
                        </div>

                        {searchResults.length > 0 && (
                          <div className="border rounded-lg divide-y">
                            {searchResults.map((result) => (
                              <button
                                key={result.userId}
                                onClick={() => setSelectedUserId(result.userId)}
                                className={`w-full text-left px-3 py-2 ${selectedUserId === result.userId ? 'bg-violet-50' : 'hover:bg-slate-50'}`}
                              >
                                <div className="font-medium text-slate-800">{result.fullName}</div>
                                <div className="text-xs text-slate-500">{result.email} {result.department ? `| ${result.department}` : ''}</div>
                                <div className="flex gap-2 mt-1">
                                  {result.alreadyMember && <Badge className="bg-green-100 text-green-700">Already Member</Badge>}
                                  {result.hasPendingRequest && <Badge className="bg-yellow-100 text-yellow-700">Pending Request</Badge>}
                                </div>
                              </button>
                            ))}
                          </div>
                        )}

                        <div className="grid sm:grid-cols-2 gap-3">
                          <div>
                            <label className="text-sm text-slate-600">Requested Position</label>
                            <select
                              value={requestedPosition}
                              onChange={(e) => setRequestedPosition(e.target.value)}
                              className="w-full mt-1 h-10 border rounded-lg px-3"
                            >
                              {positionOptions.map((p) => (
                                <option key={p} value={p}>{p}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="text-sm text-slate-600">Selected User</label>
                            <div className="h-10 border rounded-lg px-3 flex items-center text-sm text-slate-700 bg-slate-50">
                              {selectedUser ? selectedUser.fullName : 'No user selected'}
                            </div>
                          </div>
                        </div>

                        <textarea
                          value={requestReason}
                          onChange={(e) => setRequestReason(e.target.value)}
                          rows={3}
                          placeholder="Reason for adding this member"
                          className="w-full border rounded-lg px-3 py-2"
                        />

                        <Button onClick={submitMemberRequest} disabled={!selectedUserId}>
                          <UserPlus className="h-4 w-4 mr-2" />
                          Create Member Request
                        </Button>
                      </CardContent>
                    </Card>

                    <div className="grid md:grid-cols-2 gap-4">
                      <Card>
                        <CardHeader>
                          <CardTitle>Pending Requests</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {pendingRequests.length === 0 && (
                            <div className="text-sm text-slate-500">No pending requests.</div>
                          )}
                          {pendingRequests.map((request) => (
                            <div key={request.id} className="border rounded-lg p-3 bg-slate-50">
                              <div className="font-semibold text-slate-800">{request.userName}</div>
                              <div className="text-sm text-slate-500">{request.userEmail}</div>
                              <div className="text-sm mt-1">Requested as <span className="font-medium">{request.requestedPosition}</span></div>
                              {request.reason && <div className="text-sm text-slate-600 mt-1">{request.reason}</div>}
                              <div className="text-xs text-slate-500 mt-1">{new Date(request.requestedAt).toLocaleString()}</div>

                              <div className="flex gap-2 mt-3">
                                <Button size="sm" onClick={() => reviewRequest(request.id, true)}>
                                  <CheckCircle2 className="h-4 w-4 mr-1" /> Accept
                                </Button>
                                <Button size="sm" variant="destructive" onClick={() => reviewRequest(request.id, false)}>
                                  <XCircle className="h-4 w-4 mr-1" /> Reject
                                </Button>
                              </div>
                            </div>
                          ))}
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader>
                          <CardTitle>Current Event Club Members</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                          {members.length === 0 && (
                            <div className="text-sm text-slate-500">No members yet.</div>
                          )}
                          {members.map((member) => (
                            <div key={member.membershipId} className="border rounded-lg p-3 flex items-center justify-between">
                              <div>
                                <div className="font-medium text-slate-800">{member.fullName}</div>
                                <div className="text-xs text-slate-500">{member.email}</div>
                              </div>
                              <Badge variant="secondary">{member.positionDisplayName}</Badge>
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    </div>
                  </>
                )}

                {activeTab === 'events' && (
                  <>
                    <Card>
                      <CardHeader>
                        <CardTitle>Create New Event Function</CardTitle>
                        <CardDescription>
                          Example: Christmas Function with group song, dance, decoration volunteers.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid md:grid-cols-2 gap-3">
                          <input
                            value={functionName}
                            onChange={(e) => setFunctionName(e.target.value)}
                            placeholder="Function name (e.g., Christmas Celebration)"
                            className="h-10 border rounded-lg px-3"
                          />
                          <input
                            value={functionVenue}
                            onChange={(e) => setFunctionVenue(e.target.value)}
                            placeholder="Venue"
                            className="h-10 border rounded-lg px-3"
                          />
                          <input
                            type="datetime-local"
                            value={functionDate}
                            onChange={(e) => setFunctionDate(e.target.value)}
                            className="h-10 border rounded-lg px-3"
                          />
                          <input
                            value={functionDescription}
                            onChange={(e) => setFunctionDescription(e.target.value)}
                            placeholder="Function description"
                            className="h-10 border rounded-lg px-3"
                          />
                        </div>

                        <div className="border rounded-lg p-4 bg-slate-50 space-y-3">
                          <h4 className="font-semibold text-slate-800">Add Activity</h4>
                          <div className="grid md:grid-cols-2 gap-2">
                            <input
                              value={activityName}
                              onChange={(e) => setActivityName(e.target.value)}
                              placeholder="Activity name (Group Song, Dance, Decoration)"
                              className="h-10 border rounded-lg px-3"
                            />
                            <input
                              value={activityCategory}
                              onChange={(e) => setActivityCategory(e.target.value)}
                              placeholder="Category"
                              className="h-10 border rounded-lg px-3"
                            />
                            <input
                              type="datetime-local"
                              value={activityStart}
                              onChange={(e) => setActivityStart(e.target.value)}
                              className="h-10 border rounded-lg px-3"
                            />
                            <input
                              type="datetime-local"
                              value={activityEnd}
                              onChange={(e) => setActivityEnd(e.target.value)}
                              className="h-10 border rounded-lg px-3"
                            />
                          </div>
                          <textarea
                            value={activityDescription}
                            onChange={(e) => setActivityDescription(e.target.value)}
                            rows={2}
                            placeholder="Activity description"
                            className="w-full border rounded-lg px-3 py-2"
                          />

                          <div className="grid md:grid-cols-3 gap-2">
                            <input
                              value={volunteerRole}
                              onChange={(e) => setVolunteerRole(e.target.value)}
                              placeholder="Volunteer role (e.g. Decoration Volunteer)"
                              className="h-10 border rounded-lg px-3"
                            />
                            <input
                              value={volunteerCount}
                              onChange={(e) => setVolunteerCount(e.target.value)}
                              type="number"
                              min={1}
                              placeholder="Needed count"
                              className="h-10 border rounded-lg px-3"
                            />
                            <input
                              value={volunteerNotes}
                              onChange={(e) => setVolunteerNotes(e.target.value)}
                              placeholder="Volunteer notes"
                              className="h-10 border rounded-lg px-3"
                            />
                          </div>

                          <Button type="button" variant="outline" onClick={addActivityDraft}>
                            <Plus className="h-4 w-4 mr-2" />
                            Add Activity to Function
                          </Button>
                        </div>

                        {activitiesDraft.length > 0 && (
                          <div className="space-y-2">
                            <h4 className="font-semibold text-slate-800">Activities in this function</h4>
                            {activitiesDraft.map((activity, index) => (
                              <div key={`${activity.name}-${index}`} className="border rounded-lg p-3 bg-white">
                                <div className="font-medium">{activity.name} ({activity.category})</div>
                                <div className="text-xs text-slate-500">
                                  {new Date(activity.startTime).toLocaleString()} - {new Date(activity.endTime).toLocaleString()}
                                </div>
                                {activity.volunteerOpportunities.length > 0 && (
                                  <div className="text-xs text-slate-600 mt-1">
                                    Volunteer: {activity.volunteerOpportunities[0].roleName} ({activity.volunteerOpportunities[0].neededCount})
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        <Button onClick={createFunction}>
                          <PartyPopper className="h-4 w-4 mr-2" />
                          Create Event Function
                        </Button>
                      </CardContent>
                    </Card>
                  </>
                )}
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon: Icon,
}: {
  title: string;
  value: number;
  icon: typeof Users;
}) {
  return (
    <Card className="shadow-sm">
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-slate-500">{title}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
          </div>
          <div className="p-2 bg-violet-100 rounded-lg">
            <Icon className="h-5 w-5 text-violet-600" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default EventsDashboard;
