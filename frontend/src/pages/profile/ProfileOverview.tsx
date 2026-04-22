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
  Users,
  Ticket,
  Award,
  Trophy,
  Activity,
  Clock,
  Building,
  GraduationCap,
  Pencil,
  LayoutDashboard,
  BookOpen,
  ChevronRight,
  Star,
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
      if (!prev || prev.profileImageUrl === user.profileImageUrl) return prev;
      return { ...prev, profileImageUrl: user.profileImageUrl };
    });
    setImageVersion(Date.now());
  }, [user?.profileImageUrl]);

  if (loading) {
    return (
      <div className="space-y-5">
        {/* Hero skeleton */}
        <div className="rounded-2xl overflow-hidden border bg-card shadow-sm">
          <Skeleton className="h-40 md:h-52 w-full rounded-none" />
          <div className="px-6 pb-6 pt-0">
            <div className="flex flex-col sm:flex-row items-start gap-4">
              <Skeleton className="h-24 w-24 sm:h-28 sm:w-28 rounded-full ring-4 ring-background -mt-12 sm:-mt-14 flex-shrink-0" />
              <div className="flex-1 pt-2 sm:pt-5 space-y-2">
                <Skeleton className="h-7 w-52" />
                <Skeleton className="h-4 w-36" />
                <Skeleton className="h-6 w-44 rounded-full" />
              </div>
              <Skeleton className="h-9 w-28 rounded-full mt-4 sm:mt-5 flex-shrink-0" />
            </div>
          </div>
        </div>
        {/* Body skeleton */}
        <div className="grid lg:grid-cols-3 gap-5">
          {/* Left column */}
          <div className="space-y-4">
            <div className="rounded-xl border bg-card p-5 space-y-3">
              <Skeleton className="h-5 w-36 mb-1" />
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center gap-3 py-2 border-b last:border-0">
                  <Skeleton className="h-8 w-8 rounded-lg flex-shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="h-3 w-16" />
                    <Skeleton className="h-4 w-32" />
                  </div>
                </div>
              ))}
            </div>
            <div className="rounded-xl border bg-card p-5 space-y-2">
              <Skeleton className="h-5 w-20 mb-1" />
              <Skeleton className="h-16 w-full rounded-lg" />
            </div>
          </div>
          {/* Right columns */}
          <div className="lg:col-span-2 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="rounded-xl border bg-card p-4 space-y-2">
                  <Skeleton className="h-8 w-8 rounded-lg" />
                  <Skeleton className="h-7 w-10" />
                  <Skeleton className="h-3 w-20" />
                </div>
              ))}
            </div>
            <div className="rounded-xl border bg-card p-5 space-y-3">
              <Skeleton className="h-5 w-36 mb-1" />
              {[1, 2].map((i) => (
                <Skeleton key={i} className="h-20 w-full rounded-xl" />
              ))}
            </div>
            <div className="rounded-xl border bg-card p-5 space-y-3">
              <Skeleton className="h-5 w-32 mb-1" />
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-muted/30">
                  <Skeleton className="h-9 w-9 rounded-full flex-shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-28" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const isClubPresident = profile?.clubMemberships?.some(m => isPresidentPosition(m.position));
  const isMediaClubMember = profile?.clubMemberships?.some(m => m.clubType === 'MediaClub') ?? false;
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
    toReadableClubType(highestMembership?.clubType) || '';

  const infoFields = [
    profile?.email && { icon: <Mail className="h-4 w-4 text-blue-500" />, label: 'Email', value: profile.email, bg: 'bg-blue-50' },
    profile?.phoneNumber && { icon: <Phone className="h-4 w-4 text-green-500" />, label: 'Phone', value: profile.phoneNumber, bg: 'bg-green-50' },
    profile?.department && { icon: <Building className="h-4 w-4 text-purple-500" />, label: 'Department', value: profile.department, bg: 'bg-purple-50' },
    profile?.address && { icon: <MapPin className="h-4 w-4 text-orange-500" />, label: 'Address', value: profile.address, bg: 'bg-orange-50' },
    profile?.dateOfBirth && {
      icon: <Calendar className="h-4 w-4 text-pink-500" />,
      label: 'Date of Birth',
      value: new Date(profile.dateOfBirth).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
      bg: 'bg-pink-50',
    },
  ].filter(Boolean) as { icon: React.ReactNode; label: string; value: string; bg: string }[];

  const statCards = [
    { icon: <Users className="h-5 w-5 text-blue-500" />, label: 'Clubs', value: summary?.totalClubMemberships || 0, bg: 'bg-blue-50', iconBg: 'bg-blue-100', href: '/profile/clubs' },
    { icon: <Trophy className="h-5 w-5 text-yellow-500" />, label: 'Achievements', value: summary?.totalAchievements || 0, bg: 'bg-yellow-50', iconBg: 'bg-yellow-100', href: '/profile/clubs' },
    { icon: <BookOpen className="h-5 w-5 text-green-500" />, label: 'Bookings', value: summary?.totalBookings || 0, bg: 'bg-green-50', iconBg: 'bg-green-100', href: '/profile/bookings' },
    { icon: <Ticket className="h-5 w-5 text-purple-500" />, label: 'Tickets', value: summary?.openTickets || 0, bg: 'bg-purple-50', iconBg: 'bg-purple-100', href: '/profile/tickets' },
  ];

  return (
    <div className="space-y-5">
      {/* Dashboard access banner */}
      {canAccessDashboard && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 px-6 py-4 shadow-lg">
          <div className="absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-12 -left-12 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-white/20 p-2.5">
                <LayoutDashboard className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="font-bold text-white">
                  {isAdmin() ? 'Admin Dashboard' : 'Club Management'}
                </p>
                <p className="text-xs text-indigo-100 mt-0.5">
                  {isAdmin()
                    ? 'Access administrative controls and system management'
                    : `${leadershipClubs.length} club${leadershipClubs.length !== 1 ? 's' : ''} under your management`}
                </p>
              </div>
            </div>
            <Button asChild size="sm" className="bg-white text-indigo-700 hover:bg-indigo-50 font-semibold shadow flex-shrink-0 gap-1.5">
              <Link to="/dashboard">
                <LayoutDashboard className="h-4 w-4" />
                Go to Dashboard
              </Link>
            </Button>
          </div>
        </div>
      )}

      {/* Hero card */}
      <Card className="overflow-hidden border shadow-sm rounded-2xl">
        <div className="relative h-40 md:h-52 overflow-hidden">
          <img
            src="/images/profile-cover1.png"
            alt="Cover"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />
          <div className="absolute top-4 right-4 flex items-center gap-1.5 bg-white/90 backdrop-blur-sm px-3 py-1.5 rounded-full shadow text-xs font-semibold text-slate-700">
            <GraduationCap className="h-3.5 w-3.5 text-orange-500" />
            UniVerse Student
          </div>
        </div>

        <CardContent className="pt-0 pb-5 px-5 md:px-6">
          <div className="flex flex-col sm:flex-row items-start gap-4">
            {/* Avatar */}
            <div className="relative -mt-12 sm:-mt-14 flex-shrink-0">
              <Avatar className="h-24 w-24 sm:h-28 sm:w-28 ring-4 ring-background shadow-lg">
                <ProfileAvatarImage
                  imageUrl={profile?.profileImageUrl || user?.profileImageUrl}
                  userId={profile?.id || user?.id}
                  alt={profile?.firstName}
                  className="object-cover"
                  version={imageVersion}
                />
                <AvatarFallback className="bg-gradient-to-br from-slate-700 to-slate-900 text-white text-3xl font-bold">
                  {firstName.charAt(0).toUpperCase()}{lastName.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
            </div>

            {/* Info row */}
            <div className="flex-1 min-w-0 pt-2 sm:pt-4">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <h1 className="text-2xl sm:text-3xl font-bold text-foreground break-words leading-tight">
                    {displayName}
                  </h1>
                  <div className="flex items-center gap-2 text-muted-foreground text-sm flex-wrap">
                    <span className="font-medium">@{username}</span>
                    {profile?.department && (
                      <>
                        <span className="text-border">·</span>
                        <span>{profile.department}</span>
                      </>
                    )}
                  </div>
                  {highestMembership && hasHighPosition && (
                    <div className="inline-flex items-center gap-1.5 mt-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs text-amber-900 font-semibold">
                      <Award className="h-3.5 w-3.5 text-amber-600" />
                      {highestMembership.positionDisplayName}
                      {highestClubName && <><span className="text-amber-300">·</span><span>{highestClubName}</span></>}
                    </div>
                  )}
                  {profile?.bio && (
                    <p className="text-sm text-muted-foreground mt-1.5 line-clamp-2 max-w-lg">
                      {profile.bio}
                    </p>
                  )}
                </div>
                <Button asChild size="sm" variant="outline" className="gap-1.5 rounded-full border-2 border-orange-200 bg-orange-50 hover:bg-orange-100 text-orange-700 font-semibold flex-shrink-0 self-start sm:mt-0">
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

      {/* Body: left info sidebar + right main area */}
      <div className="grid lg:grid-cols-3 gap-5 items-start">

        {/* ── Left column: personal info + quick links ── */}
        <div className="space-y-4">

          {/* Personal Info */}
          <Card className="shadow-sm">
            <CardHeader className="pb-3 pt-4 px-5">
              <CardTitle className="flex items-center gap-2 text-base">
                <User className="h-4 w-4 text-primary" />
                Personal Info
              </CardTitle>
            </CardHeader>
            <CardContent className="px-5 pb-4 pt-0">
              {infoFields.length > 0 ? (
                <div className="divide-y divide-border">
                  {infoFields.map((field, i) => (
                    <div key={i} className="flex items-center gap-3 py-2.5">
                      <div className={`p-1.5 rounded-md ${field.bg} flex-shrink-0`}>
                        {field.icon}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wide">{field.label}</p>
                        <p className="text-sm font-medium text-foreground truncate">{field.value}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="py-6 text-center text-muted-foreground text-sm">
                  <User className="h-8 w-8 mx-auto mb-2 opacity-30" />
                  <p>No details added yet.</p>
                  <Link to="/profile/edit" className="text-primary text-xs font-medium hover:underline mt-1 inline-block">
                    Add your info →
                  </Link>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Quick links */}
          <Card className="shadow-sm">
            <CardHeader className="pb-3 pt-4 px-5">
              <CardTitle className="flex items-center gap-2 text-base">
                <Star className="h-4 w-4 text-primary" />
                Quick Links
              </CardTitle>
            </CardHeader>
            <CardContent className="px-3 pb-3 pt-0 space-y-1">
              {[
                { to: '/profile/bookings', icon: <BookOpen className="h-4 w-4 text-green-500" />, label: 'Booking History' },
                { to: '/profile/tickets', icon: <Ticket className="h-4 w-4 text-purple-500" />, label: 'My Tickets' },
                { to: '/profile/clubs', icon: <Trophy className="h-4 w-4 text-yellow-500" />, label: 'Clubs & Achievements' },
                { to: '/profile/settings', icon: <Users className="h-4 w-4 text-blue-500" />, label: 'Settings' },
                ...(isMediaClubMember
                  ? [{ to: '/profile/media-gallery', icon: <Activity className="h-4 w-4 text-indigo-500" />, label: 'Media Gallery Requests' }]
                  : []),
              ].map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-muted/60 transition-colors group"
                >
                  {link.icon}
                  <span className="text-sm font-medium text-foreground flex-1">{link.label}</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </Link>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* ── Right columns: stats + clubs + activity ── */}
        <div className="lg:col-span-2 space-y-5">

          {/* Stat cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {statCards.map((stat, i) => (
              <Link key={i} to={stat.href} className="block">
                <Card className={`${stat.bg} border shadow-sm hover:shadow-md transition-all group cursor-pointer h-full`}>
                  <CardContent className="p-4">
                    <div className={`w-9 h-9 rounded-lg ${stat.iconBg} flex items-center justify-center mb-3`}>
                      {stat.icon}
                    </div>
                    <p className="text-2xl font-bold text-foreground">{stat.value}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 font-medium">{stat.label}</p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>

          {/* Club memberships */}
          <Card className="shadow-sm">
            <CardHeader className="pb-3 pt-4 px-5 border-b">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Users className="h-4 w-4 text-primary" />
                  Club Memberships
                </CardTitle>
                <Link to="/profile/clubs" className="text-xs text-primary hover:underline font-medium flex items-center gap-0.5">
                  View all <ChevronRight className="h-3 w-3" />
                </Link>
              </div>
              <CardDescription className="mt-0.5">Your club affiliations and positions</CardDescription>
            </CardHeader>
            <CardContent className="pt-4 px-5 pb-5">
              {profile?.clubMemberships && profile.clubMemberships.length > 0 ? (
                <div className="space-y-3">
                  {profile.clubMemberships.map((membership, index) => {
                    const isPresidentMember = isPresidentPosition(membership.position);
                    const isVicePresidentMember = isVicePresidentPosition(membership.position);
                    const normalizedPos = normalizePosition(membership.position);
                    const membershipClubLabel = getClubLabel(membership);
                    const positionLabel = membership.positionDisplayName || toTitleCase(membership.position) || 'Member';

                    return (
                      <div
                        key={index}
                        className={`flex items-start gap-3 p-4 rounded-xl border-2 hover:shadow-md transition-all ${
                          membership.isLeadership || isPresidentMember || isVicePresidentMember
                            ? 'bg-gradient-to-r from-yellow-50 to-amber-50 border-yellow-200'
                            : normalizedPos === 'secretary' || normalizedPos === 'treasurer'
                            ? 'bg-gradient-to-r from-green-50 to-teal-50 border-green-200'
                            : 'bg-gradient-to-r from-blue-50 to-slate-50 border-blue-100'
                        }`}
                      >
                        <div className={`p-2.5 rounded-lg flex-shrink-0 ${
                          isPresidentMember || isVicePresidentMember ? 'bg-amber-100' :
                          normalizedPos === 'secretary' || normalizedPos === 'treasurer' ? 'bg-green-100' : 'bg-blue-100'
                        }`}>
                          {isPresidentMember ? (
                            <Trophy className="h-4 w-4 text-amber-600" />
                          ) : (
                            <Users className="h-4 w-4 text-blue-600" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1.5">
                            <span className="font-semibold text-sm text-foreground">{membershipClubLabel}</span>
                            <Badge className={`${clubTypeColors[membership.clubType] || 'bg-gray-100'} text-[11px] px-2 py-0.5`}>
                              {toReadableClubType(membership.clubType)}
                            </Badge>
                            {membership.isLeadership && (
                              <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-[11px] gap-1">
                                <Award className="h-2.5 w-2.5" /> Leadership
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-wrap text-xs text-muted-foreground">
                            <Badge variant="outline" className={`${positionColors[membership.position] || ''} text-[11px]`}>
                              {positionLabel}
                            </Badge>
                            <span>· Joined {new Date(membership.joinedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short' })}</span>
                          </div>
                        </div>
                        {isPresidentMember && (
                          <Button asChild size="sm" className="gap-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs flex-shrink-0 h-8 px-3">
                            <Link to="/dashboard">
                              <LayoutDashboard className="h-3.5 w-3.5" />
                              Dashboard
                            </Link>
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-10 text-center text-muted-foreground">
                  <Users className="h-10 w-10 mx-auto mb-3 opacity-25" />
                  <p className="font-medium text-sm">No club memberships yet</p>
                  <p className="text-xs mt-1">Join a club to enhance your campus experience</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Recent Activity */}
          {summary?.recentActivities && summary.recentActivities.length > 0 && (
            <Card className="shadow-sm">
              <CardHeader className="pb-3 pt-4 px-5 border-b">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Activity className="h-4 w-4 text-primary" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 px-5 pb-5">
                <div className="space-y-2">
                  {summary.recentActivities.map((activity, index) => (
                    <div key={index} className="flex items-start gap-3 p-3 bg-muted/30 rounded-lg hover:bg-muted/50 transition-colors">
                      <div className="p-2 rounded-full bg-primary/10 text-primary flex-shrink-0">
                        {activity.icon === 'calendar' ? <Calendar className="h-3.5 w-3.5" /> :
                         activity.icon === 'ticket' ? <Ticket className="h-3.5 w-3.5" /> :
                         <Activity className="h-3.5 w-3.5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground leading-snug">{activity.description}</p>
                        <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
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
      </div>
    </div>
  );
}
