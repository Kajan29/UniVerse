import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarDays, MapPin, Shield, Trophy } from 'lucide-react';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { SectionHeading, SectionLabel } from '@/components/landing/SectionComponents';
import StatsList from '@/components/SportsHub/StatsList';
import { sportsHubService } from '@/services/sportsHubService';
import type { TeamDetails } from '@/types/sportsHub';

const TeamDetailsPage = () => {
  const { teamId } = useParams<{ teamId: string }>();
  const [data, setData] = useState<TeamDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!teamId) return;

    const load = async () => {
      try {
        setLoading(true);
        setData(await sportsHubService.getTeamDetails(Number(teamId)));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [teamId]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <section className="py-16">
        <div className="container mx-auto px-4">
          <SectionLabel label="Team Details" />
          {loading ? (
            <p className="text-muted-foreground">Loading team details...</p>
          ) : !data ? (
            <p className="text-muted-foreground">Team not found.</p>
          ) : (
            <>
              <div className="rounded-3xl bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-700 p-6 text-white shadow-xl shadow-emerald-200">
                <SectionHeading>{data.teamName}</SectionHeading>
                <div className="mt-4 grid gap-3 text-sm text-emerald-50 md:grid-cols-2">
                  <p className="inline-flex items-center gap-1.5"><Shield size={14} /> Captain: {data.captainName}</p>
                  <p className="inline-flex items-center gap-1.5"><Trophy size={14} /> {data.sportName}</p>
                  <p>Matches: {data.matchesPlayed}</p>
                  <p>Record: {data.wins}W/{data.losses}L</p>
                </div>
              </div>

              <div className="mt-8 grid gap-6 lg:grid-cols-3">
                <div className="lg:col-span-2 rounded-xl border border-border bg-card p-5">
                  <h3 className="text-lg font-semibold">Team Members</h3>
                  <div className="mt-4 grid gap-4 md:grid-cols-2">
                    {data.members.map((member) => (
                      <div key={member.playerId} className="rounded-xl border border-border p-4 hover:bg-slate-50/40 transition-colors">
                        <div className="flex items-center justify-between">
                          <div>
                            <Link to={`/sports/players/${member.playerId}`} className="font-semibold text-primary hover:underline">
                              {member.playerName}
                            </Link>
                            <p className="text-sm text-muted-foreground">Role: {member.role}</p>
                          </div>
                        </div>
                        <div className="mt-3">
                          <StatsList stats={member.aggregatedStats} emptyLabel="No aggregated stats yet." />
                        </div>
                      </div>
                    ))}
                    {!data.members.length && <p className="text-sm text-muted-foreground">No members found for this team.</p>}
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-card p-5">
                  <h3 className="text-lg font-semibold">Match History</h3>
                  <div className="mt-4 space-y-3">
                    {data.matchHistory.map((match) => (
                      <Link
                        key={match.matchId}
                        to={`/sports/matches/${match.matchId}`}
                        className="block rounded-lg border border-border p-3 hover:border-primary hover:bg-slate-50/50 transition-colors"
                      >
                        <p className="font-medium">vs {match.opponent}</p>
                        <p className="mt-1 text-xs text-muted-foreground">{match.teamScore} - {match.opponentScore} • {match.result}</p>
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground"><CalendarDays size={12} /> {new Date(match.matchDate).toLocaleDateString()}</p>
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground"><MapPin size={12} /> {match.venue || 'Venue not set'}</p>
                      </Link>
                    ))}
                    {!data.matchHistory.length && <p className="text-sm text-muted-foreground">No match history available yet.</p>}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </section>
      <Footer />
    </div>
  );
};

export default TeamDetailsPage;
