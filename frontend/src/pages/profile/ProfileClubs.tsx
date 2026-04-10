import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { profileService, UserAchievement, UserParticipation, ClubMembershipDetail, UserProfile } from '@/services/profileService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Users,
  Award,
  Trophy,
  Calendar,
  Star,
  Shield,
  Medal,
  Target
} from 'lucide-react';

const clubTypeConfig: Record<string, { color: string; icon: React.ReactNode }> = {
  MediaClub: {
    color: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: <Star className="h-5 w-5 text-blue-600" />,
  },
  SportsClub: {
    color: 'bg-orange-100 text-orange-800 border-orange-200',
    icon: <Trophy className="h-5 w-5 text-orange-600" />,
  },
  EventManagement: {
    color: 'bg-purple-100 text-purple-800 border-purple-200',
    icon: <Calendar className="h-5 w-5 text-purple-600" />,
  },
};

const positionConfig: Record<string, { color: string; icon: React.ReactNode }> = {
  President: {
    color: 'bg-yellow-100 text-yellow-800 border-yellow-300',
    icon: <Shield className="h-4 w-4" />,
  },
  VicePresident: {
    color: 'bg-amber-100 text-amber-800 border-amber-200',
    icon: <Award className="h-4 w-4" />,
  },
  Secretary: {
    color: 'bg-green-100 text-green-800 border-green-200',
    icon: <Medal className="h-4 w-4" />,
  },
  Treasurer: {
    color: 'bg-teal-100 text-teal-800 border-teal-200',
    icon: <Target className="h-4 w-4" />,
  },
  Member: {
    color: 'bg-gray-100 text-gray-800 border-gray-200',
    icon: <Users className="h-4 w-4" />,
  },
};

export default function ProfileClubs() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [achievements, setAchievements] = useState<UserAchievement[]>([]);
  const [participations, setParticipations] = useState<UserParticipation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileData, achievementsData, participationsData] = await Promise.all([
          profileService.getProfile(),
          profileService.getAchievements(),
          profileService.getParticipations(),
        ]);
        setProfile(profileData);
        setAchievements(achievementsData);
        setParticipations(participationsData);
      } catch (error) {
        console.error('Failed to fetch data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl">
        {/* Title */}
        <div className="space-y-1.5">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-80" />
        </div>
        {/* Leadership highlight card */}
        <div className="rounded-xl border bg-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-5 rounded" />
            <Skeleton className="h-5 w-40" />
          </div>
          <div className="flex flex-wrap gap-3">
            {[1, 2].map((i) => (
              <Skeleton key={i} className="h-10 w-48 rounded-lg" />
            ))}
          </div>
        </div>
        {/* Tab strip */}
        <Skeleton className="h-10 w-full rounded-lg" />
        {/* Membership cards grid */}
        <div className="grid md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-xl border bg-card overflow-hidden">
              <div className="h-2 w-full bg-muted" />
              <div className="p-6 flex items-start gap-4">
                <Skeleton className="w-12 h-12 rounded-lg flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-40" />
                  <div className="flex gap-2">
                    <Skeleton className="h-5 w-24 rounded-full" />
                    <Skeleton className="h-5 w-20 rounded-full" />
                  </div>
                  <Skeleton className="h-4 w-32" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const memberships = profile?.clubMemberships || [];
  const leadershipRoles = memberships.filter((m) => m.isLeadership);

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold">Clubs & Achievements</h1>
        <p className="text-muted-foreground">
          Your club memberships, achievements, and event participations
        </p>
      </div>

      {/* Leadership Highlight */}
      {leadershipRoles.length > 0 && (
        <Card className="bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-800">
              <Award className="h-5 w-5" />
              Leadership Positions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-3">
              {leadershipRoles.map((role, index) => (
                <div
                  key={index}
                  className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg border border-yellow-200 shadow-sm"
                >
                  {positionConfig[role.position]?.icon || <Award className="h-4 w-4" />}
                  <span className="font-medium">{role.positionDisplayName}</span>
                  <span className="text-muted-foreground">-</span>
                  <span>{role.clubName}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="memberships" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="memberships" className="gap-2">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Memberships</span>
          </TabsTrigger>
          <TabsTrigger value="achievements" className="gap-2">
            <Trophy className="h-4 w-4" />
            <span className="hidden sm:inline">Achievements</span>
          </TabsTrigger>
          <TabsTrigger value="participations" className="gap-2">
            <Calendar className="h-4 w-4" />
            <span className="hidden sm:inline">Participations</span>
          </TabsTrigger>
        </TabsList>

        {/* Memberships Tab */}
        <TabsContent value="memberships" className="mt-6">
          {memberships.length > 0 ? (
            <div className="grid md:grid-cols-2 gap-4">
              {memberships.map((membership, index) => {
                const clubConfig = clubTypeConfig[membership.clubType] || {
                  color: 'bg-gray-100 text-gray-800',
                  icon: <Users className="h-5 w-5" />,
                };
                const posConfig = positionConfig[membership.position] || positionConfig.Member;

                return (
                  <Card key={index} className="overflow-hidden">
                    <div className={`h-2 ${clubConfig.color.split(' ')[0]}`} />
                    <CardContent className="p-6">
                      <div className="flex items-start gap-4">
                        <div className="p-3 rounded-lg bg-muted">
                          {clubConfig.icon}
                        </div>
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg">{membership.clubName}</h3>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge className={posConfig.color}>
                              {posConfig.icon}
                              <span className="ml-1">{membership.positionDisplayName}</span>
                            </Badge>
                            {membership.isLeadership && (
                              <Badge variant="outline" className="text-yellow-600 border-yellow-300">
                                <Award className="h-3 w-3 mr-1" />
                                Leadership
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mt-3">
                            Member since {new Date(membership.joinedAt).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                            })}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="font-medium">No club memberships yet</p>
                <p className="text-sm mt-1">
                  Join a club to participate in activities and events
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Achievements Tab */}
        <TabsContent value="achievements" className="mt-6">
          {achievements.length > 0 ? (
            <div className="grid md:grid-cols-2 gap-4">
              {achievements.map((achievement) => (
                <Card key={achievement.id} className="overflow-hidden">
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="p-3 rounded-lg bg-yellow-100">
                        <Trophy className="h-6 w-6 text-yellow-600" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold">{achievement.title}</h3>
                        {achievement.description && (
                          <p className="text-sm text-muted-foreground mt-1">
                            {achievement.description}
                          </p>
                        )}
                        <div className="flex items-center gap-2 mt-3">
                          {achievement.clubName && (
                            <Badge variant="outline">{achievement.clubName}</Badge>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {new Date(achievement.achievedAt).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                <Trophy className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="font-medium">No achievements yet</p>
                <p className="text-sm mt-1">
                  Participate in clubs and events to earn achievements
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Participations Tab */}
        <TabsContent value="participations" className="mt-6">
          {participations.length > 0 ? (
            <div className="space-y-4">
              {participations.map((participation) => (
                <Card key={participation.id}>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-semibold">{participation.eventName}</h3>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline">{participation.eventType}</Badge>
                          {participation.clubName && (
                            <span className="text-sm text-muted-foreground">
                              {participation.clubName}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge>{participation.role}</Badge>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(participation.eventDate).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-12 text-center text-muted-foreground">
                <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p className="font-medium">No event participations yet</p>
                <p className="text-sm mt-1">
                  Participate in events to build your history
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
