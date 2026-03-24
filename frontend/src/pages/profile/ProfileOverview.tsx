import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { profileService, ProfileDashboardSummary, UserProfile, type ClubMembershipDetail } from '@/services/profileService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import ProfileAvatarImage from '@/components/profile/ProfileAvatarImage';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  User,
  Mail,
  Phone,
  MapPin,
  Calendar,
  Edit,
  Users,
  Ticket,
  BookOpen,
  Award,
  Trophy,
  Activity,
  Clock,
  Building,
  GraduationCap,
  Pencil,
  LayoutDashboard,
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

const normalizePosition = (position?: string | null) =>
  (position || '').toLowerCase().replace(/[\s_-]/g, '');

const isPresidentPosition = (position?: string | null) =>
  normalizePosition(position) === 'president';

const isVicePresidentPosition = (position?: string | null) =>
  normalizePosition(position) === 'vicepresident';

const positionPriority: Record<string, number> = {
  president: 5,
  vicepresident: 4,
  secretary: 3,
  treasurer: 2,
  member: 1,
};

const toTitleCase = (value?: string | null) => {
  if (!value) return '';
  return value
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
};

const toReadableClubType = (value?: string | null) => {
  if (!value) return '';
  return value
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]/g, ' ')
    .trim();
};

const getClubLabel = (membership?: ClubMembershipDetail | null) => {
  if (!membership) return 'Club';
  return (
    (membership.clubName || '').trim() ||
    toReadableClubType(membership.clubType) ||
    'Club'
  );
};

export default function ProfileOverview() {
  const { user, isAdmin, getLeadershipClubs } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [summary, setSummary] = useState<ProfileDashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageVersion, setImageVersion] = useState<number>(Date.now());

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileData, summaryData] = await Promise.all([
          profileService.getProfile(),
          profileService.getDashboardSummary(),
        ]);
        setProfile(profileData);
        setSummary(summaryData);
        setImageVersion(Date.now());
      } catch (error) {
        console.error('Failed to fetch profile data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  useEffect(() => {
    if (!user?.profileImageUrl) return;

    setProfile((prev) => {
      if (!prev || prev.profileImageUrl === user.profileImageUrl) {
        return prev;
      }

      return { ...prev, profileImageUrl: user.profileImageUrl };
    });
    setImageVersion(Date.now());
  }, [user?.profileImageUrl]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-6">
          <Skeleton className="h-24 w-24 rounded-full" />
          <div className="space-y-2">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <div className="grid md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      </div>
    );
  }

  // Check if user can access dashboard (admin or club president)
  const isClubPresident = profile?.clubMemberships?.some(m => isPresidentPosition(m.position));
  const canAccessDashboard = isAdmin() || isClubPresident;
  const leadershipClubs = getLeadershipClubs();
  const firstName = toTitleCase(profile?.firstName || user?.firstName);
  const lastName = toTitleCase(profile?.lastName || user?.lastName);
  const displayName = [firstName, lastName].filter(Boolean).join(' ').trim() || 'Student Profile';
  const username = profile?.username || user?.username || user?.email?.split('@')[0] || 'student';
  const highestMembership = (profile?.clubMemberships || []).reduce<ClubMembershipDetail | null>((highest, current) => {
    if (!highest) return current;

    const highestRank = positionPriority[normalizePosition(highest.position)] || 0;
    const currentRank = positionPriority[normalizePosition(current.position)] || 0;

    return currentRank > highestRank ? current : highest;
  }, null);
  const hasHighPosition = (positionPriority[normalizePosition(highestMembership?.position)] || 0) >= 2;
  const highestClubName =
    (highestMembership?.clubName || '').trim() ||
    toReadableClubType(highestMembership?.clubType) ||
    '';

  const statCards = [
    {
      icon: <Users className="h-6 w-6 text-blue-500" />,
      label: 'Club Memberships',
      value: summary?.totalClubMemberships || 0,
      color: 'bg-blue-50 border-blue-200',
    },
    {
      icon: <Trophy className="h-6 w-6 text-yellow-500" />,
      label: 'Achievements',
      value: summary?.totalAchievements || 0,
      color: 'bg-yellow-50 border-yellow-200',
    },
    {
      icon: <Calendar className="h-6 w-6 text-green-500" />,
      label: 'Total Bookings',
      value: summary?.totalBookings || 0,
      color: 'bg-green-50 border-green-200',
    },
    {
      icon: <Ticket className="h-6 w-6 text-purple-500" />,
      label: 'Open Tickets',
      value: summary?.openTickets || 0,
      color: 'bg-purple-50 border-purple-200',
    },
  ];

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Dashboard Access Banner - Show for Club Presidents and Admins */}
      {canAccessDashboard && (
        <div className="relative overflow-hidden rounded-2xl shadow-lg bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 border-0">
          {/* Decorative shapes */}
          <div className="absolute top-0 right-0 -mr-20 -mt-20 h-40 w-40 bg-white/10 rounded-full blur-2xl" />
          <div className="absolute bottom-0 left-0 -ml-20 -mb-20 h-40 w-40 bg-white/10 rounded-full blur-2xl" />
          
          <div className="relative px-6 py-5 sm:px-8 sm:py-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-xl bg-white/20 backdrop-blur-sm">
                <LayoutDashboard className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-white font-bold text-base sm:text-lg">
                  {isAdmin() ? 'Admin Dashboard' : 'Club Management'}
                </p>
                <p className="text-indigo-100 text-xs sm:text-sm mt-0.5">
                  {isAdmin() 
                    ? 'Access administrative controls and system management'
                    : `${leadershipClubs.length} club${leadershipClubs.length !== 1 ? 's' : ''} under your management`
                  }
                </p>
              </div>
            </div>
            <Button
              asChild
              size="lg"
              className="gap-2 bg-white text-indigo-700 hover:bg-indigo-50 font-semibold shadow-lg hover:shadow-xl transition-all flex-shrink-0"
            >
              <Link to="/dashboard" className="flex items-center gap-2">
                <LayoutDashboard className="h-5 w-5" />
                <span>Go to Dashboard</span>
              </Link>
            </Button>
          </div>
        </div>
      )}

      {/* Hero Section with Cover Image */}
      <Card className="overflow-hidden shadow-xl border-0 rounded-2xl">
        {/* Cover Image */}
        <div className="relative h-40 md:h-48 overflow-hidden">
          <img
            src="/images/profile-cover1.png"
            alt="Campus Cover"
            className="w-full h-full object-cover"
          />
          {/* Overlay gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

          {/* UniVerse Student Badge */}
          <div className="absolute top-4 right-4 flex items-center gap-2 bg-white/95 backdrop-blur-sm px-4 py-2 rounded-full shadow-lg">
            <GraduationCap className="h-4 w-4 text-orange-500" />
            <span className="text-slate-800 text-sm font-bold">UniVerse Student</span>
          </div>
        </div>

        {/* Profile Info Section */}
        <CardContent className="relative pt-0 pb-6 px-6">
          <div className="flex flex-col sm:flex-row items-start gap-4">
            {/* Avatar - Overlapping the cover */}
            <div className="relative flex-shrink-0 -mt-12 sm:-mt-14">
              <Avatar className="h-24 w-24 sm:h-28 sm:w-28 ring-4 ring-white shadow-xl">
                <ProfileAvatarImage
                  imageUrl={profile?.profileImageUrl || user?.profileImageUrl}
                  userId={profile?.id || user?.id}
                  alt={profile?.firstName}
                  className="object-cover"
                  version={imageVersion}
                />
                <AvatarFallback className="bg-gradient-to-br from-slate-700 to-slate-800 text-white text-3xl sm:text-4xl font-bold flex items-center justify-center">
                  {firstName.charAt(0).toUpperCase()}{lastName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>

            {/* Name and Info */}
            <div className="flex-1 pt-2 sm:pt-4 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 sm:gap-4">
                <div className="space-y-1.5 min-w-0">
                  <h1 className="text-2xl sm:text-3xl font-bold leading-tight text-slate-900 break-words">
                    {displayName}
                  </h1>
                  <div className="flex items-center gap-2 sm:gap-3 text-slate-600 flex-wrap">
                    <span className="font-medium">@{username}</span>
                    {profile?.department && (
                      <>
                        <span className="text-slate-300">|</span>
                        <span className="font-medium text-slate-700">{profile.department}</span>
                      </>
                    )}
                  </div>
                  {highestMembership && hasHighPosition && (
                    <div className="inline-flex items-center gap-2 mt-2 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm text-amber-900">
                      <Award className="h-4 w-4 text-amber-700" />
                      <span className="font-semibold">{highestMembership.positionDisplayName}</span>
                      {highestClubName && <span className="text-amber-400">|</span>}
                      {highestClubName && <span className="font-medium">{highestClubName}</span>}
                    </div>
                  )}
                </div>

                <Button
                  asChild
                  size="sm"
                  variant="outline"
                  className="gap-1.5 rounded-full border-2 border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-700 font-semibold px-4 h-9 w-fit"
                >
                  <Link to="/profile/edit">
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Profile
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {statCards.map((stat, index) => (
          <Card key={index} className={`${stat.color} border-2 shadow-md hover:shadow-lg transition-all duration-300 group cursor-pointer`}>
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground font-semibold mb-2">{stat.label}</p>
                  <p className="text-4xl font-bold text-slate-900">{stat.value}</p>
                </div>
                <div className="p-3 bg-white/60 rounded-lg group-hover:scale-110 transition-transform">{stat.icon}</div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <Card className="border-2 shadow-md">
          <CardHeader className="bg-gradient-to-r from-slate-50 to-blue-50 border-b-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <User className="h-5 w-5 text-blue-600" />
              Personal Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 pt-6">
            {profile?.email && (
              <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-blue-50 to-slate-50 rounded-xl border-2 border-blue-100 hover:shadow-md transition-all">
                <Mail className="h-5 w-5 text-blue-600 flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-slate-600 font-semibold">Email</p>
                  <p className="font-semibold text-slate-800 truncate">{profile.email}</p>
                </div>
              </div>
            )}

            {profile?.phoneNumber && (
              <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-green-50 to-slate-50 rounded-xl border-2 border-green-100 hover:shadow-md transition-all">
                <Phone className="h-5 w-5 text-green-600 flex-shrink-0" />
                <div>
                  <p className="text-xs text-slate-600 font-semibold">Phone</p>
                  <p className="font-semibold text-slate-800">{profile.phoneNumber}</p>
                </div>
              </div>
            )}

            {profile?.department && (
              <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-purple-50 to-slate-50 rounded-xl border-2 border-purple-100 hover:shadow-md transition-all">
                <Building className="h-5 w-5 text-purple-600 flex-shrink-0" />
                <div>
                  <p className="text-xs text-slate-600 font-semibold">Department</p>
                  <p className="font-semibold text-slate-800">{profile.department}</p>
                </div>
              </div>
            )}

            {profile?.address && (
              <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-orange-50 to-slate-50 rounded-xl border-2 border-orange-100 hover:shadow-md transition-all">
                <MapPin className="h-5 w-5 text-orange-600 flex-shrink-0" />
                <div>
                  <p className="text-xs text-slate-600 font-semibold">Address</p>
                  <p className="font-semibold text-slate-800">{profile.address}</p>
                </div>
              </div>
            )}

            {profile?.dateOfBirth && (
              <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-pink-50 to-slate-50 rounded-xl border-2 border-pink-100 hover:shadow-md transition-all">
                <Calendar className="h-5 w-5 text-pink-600 flex-shrink-0" />
                <div>
                  <p className="text-xs text-slate-600 font-semibold">Date of Birth</p>
                  <p className="font-semibold text-slate-800">
                    {new Date(profile.dateOfBirth).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-2 shadow-md">
          <CardHeader className="bg-gradient-to-r from-slate-50 to-blue-50 border-b-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Users className="h-5 w-5 text-blue-600" />
              Club Memberships
            </CardTitle>
            <CardDescription className="text-base">Your club affiliations and positions</CardDescription>
          </CardHeader>
          <CardContent className="pt-6">
            {profile?.clubMemberships && profile.clubMemberships.length > 0 ? (
              <div className="space-y-3">
                {profile.clubMemberships.map((membership, index) => {
                  const isPresidentMember = isPresidentPosition(membership.position);
                  const isVicePresidentMember = isVicePresidentPosition(membership.position);
                  const normalizedPosition = normalizePosition(membership.position);
                  const membershipClubLabel = getClubLabel(membership);
                  const positionLabel = membership.positionDisplayName || toTitleCase(membership.position) || 'Member';

                  return (
                    <div
                      key={index}
                      className={`p-4 rounded-xl border-2 hover:shadow-md transition-all ${
                        membership.isLeadership || isPresidentMember || isVicePresidentMember
                          ? 'bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-300'
                          : normalizedPosition === 'secretary' || normalizedPosition === 'treasurer'
                          ? 'bg-gradient-to-r from-green-50 to-teal-50 border-green-300'
                          : 'bg-gradient-to-r from-blue-50 to-slate-50 border-blue-200'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 flex-wrap mb-2">
                            <Badge className={`${clubTypeColors[membership.clubType] || 'bg-gray-100'} text-xs font-semibold px-3 py-1`}>
                              {membershipClubLabel}
                            </Badge>
                            {membership.isLeadership && (
                              <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-xs font-bold gap-1 flex items-center">
                                <Award className="h-3 w-3" />
                                Leadership
                              </Badge>
                            )}
                            {isPresidentMember && (
                              <Badge className="bg-yellow-100 text-yellow-900 border-yellow-300 text-xs font-bold">
                                Club President
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant="outline" className={`${positionColors[membership.position] || ''} text-xs font-semibold`}>
                              {positionLabel}
                            </Badge>
                            <span className="text-xs text-slate-600 font-medium">
                              • Joined {new Date(membership.joinedAt).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                              })}
                            </span>
                          </div>

                          {isPresidentMember && (
                            <Button
                              asChild
                              size="sm"
                              className="mt-3 gap-2 bg-amber-600 hover:bg-amber-700 text-white"
                            >
                              <Link to="/dashboard">
                                <LayoutDashboard className="h-4 w-4" />
                                Open Dashboard
                              </Link>
                            </Button>
                          )}
                        </div>
                        {isPresidentMember && (
                          <div className="p-2 rounded-lg bg-amber-200/30 flex-shrink-0">
                            <LayoutDashboard className="h-5 w-5 text-amber-700" />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-10">
                <Users className="h-12 w-12 mx-auto mb-3 text-slate-300" />
                <p className="font-semibold text-slate-800 mb-1">No club memberships yet</p>
                <p className="text-sm text-slate-600">Join a club to get started and enhance your experience!</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {summary?.recentActivities && summary.recentActivities.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-primary" />
              Recent Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {summary.recentActivities.map((activity, index) => (
                <div key={index} className="flex items-start gap-4 p-3 bg-muted/30 rounded-lg">
                  <div className="p-2 rounded-full bg-primary/10 text-primary">
                    {activity.icon === 'calendar' && <Calendar className="h-4 w-4" />}
                    {activity.icon === 'ticket' && <Ticket className="h-4 w-4" />}
                    {!activity.icon && <Activity className="h-4 w-4" />}
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">{activity.description}</p>
                    <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      {new Date(activity.timestamp).toLocaleString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
