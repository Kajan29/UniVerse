import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { CalendarDays, MapPin, Shield, Users } from 'lucide-react';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { SectionHeading, SectionLabel } from '@/components/landing/SectionComponents';
import { sportsHubService } from '@/services/sportsHubService';
import type { SportDetails } from '@/types/sportsHub';

const SportDetailsPage = () => {
  const { sportId } = useParams<{ sportId: string }>();
  const [data, setData] = useState<SportDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sportId) return;

    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const result = await sportsHubService.getSportDetails(Number(sportId));
        setData(result);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load sport details.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [sportId]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <section className="py-16">
        <div className="container mx-auto px-4">
          <SectionLabel label="Sport Details" />
          {loading ? (
            <p className="text-muted-foreground">Loading...</p>
          ) : error ? (
            <p className="text-red-500">{error}</p>
          ) : !data ? (
            <p className="text-muted-foreground">Sport not found.</p>
          ) : (
            <>
              <div className="rounded-3xl bg-gradient-to-r from-indigo-700 via-blue-700 to-cyan-600 p-6 text-white shadow-xl shadow-indigo-200">
                <SectionHeading>
                  {data.icon} {data.sportName}
                </SectionHeading>
                <p className="mt-2 text-blue-100">All matches, captains, players, score, date and venue in one view.</p>
                <div className="mt-4 inline-flex rounded-full border border-blue-200/60 bg-white/10 px-4 py-1.5 text-sm font-semibold">
                  Total Matches Played: {data.totalMatchesPlayed}
                </div>
              </div>

              <div className="mt-8 grid gap-6 lg:grid-cols-3">
                <div className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
                  <h3 className="text-lg font-semibold">All Matches</h3>
                  <div className="mt-4 space-y-3">
                    {data.matches.map((match) => {
                      const participants = match.participants ?? [];
                      return (
                      <Link
                        to={`/sports/matches/${match.id}`}
                        key={match.id}
                        className="block rounded-xl border border-border p-4 hover:border-primary hover:bg-blue-50/30 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-semibold text-base">{match.teamAName} vs {match.teamBName}</p>
                          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                            {match.teamAScore} - {match.teamBScore}
                          </span>
                        </div>

                        <div className="mt-2 grid gap-2 text-sm text-muted-foreground md:grid-cols-2">
                          <p className="inline-flex items-center gap-1.5"><Shield size={14} /> Captains: {match.teamACaptain} / {match.teamBCaptain}</p>
                          <p className="inline-flex items-center gap-1.5"><CalendarDays size={14} /> {new Date(match.matchDate).toLocaleString()}</p>
                          <p className="inline-flex items-center gap-1.5"><MapPin size={14} /> {match.venue || 'Venue not set'}</p>
                          <p>Winner: <span className="font-semibold text-foreground">{match.winner || 'Draw'}</span></p>
                        </div>

                        {!!participants.length && (
                          <div className="mt-3 flex flex-wrap gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                              <Users size={12} /> Played By
                            </span>
                            {participants.slice(0, 6).map((name) => (
                              <span key={`${match.id}-${name}`} className="rounded-full bg-blue-100 px-2.5 py-1 text-[11px] font-medium text-blue-700">
                                {name}
                              </span>
                            ))}
                            {participants.length > 6 && (
                              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                                +{participants.length - 6} more
                              </span>
                            )}
                          </div>
                        )}
                      </Link>
                      );
                    })}
                    {!data.matches.length && <p className="text-sm text-muted-foreground">No matches available.</p>}
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-card p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">Teams</h3>
                    <Link to={`/sports/${data.sportId}/teams`} className="text-sm font-semibold text-primary hover:underline">
                      View all teams
                    </Link>
                  </div>
                  <div className="mt-4 space-y-3">
                    {data.teams.slice(0, 6).map((team) => (
                      <Link
                        key={team.teamId}
                        to={`/sports/teams/${team.teamId}`}
                        className="block rounded-lg border border-border p-3 hover:border-primary hover:bg-blue-50/30 transition-colors"
                      >
                        <p className="font-medium">{team.teamName}</p>
                        <p className="mt-1 text-xs text-muted-foreground">Captain: {team.captainName}</p>
                        <p className="text-xs text-muted-foreground">Members: {team.memberCount}</p>
                        <p className="text-sm text-muted-foreground">{team.matchesPlayed} matches • {team.wins}W/{team.losses}L</p>
                      </Link>
                    ))}
                    {!data.teams.length && <p className="text-sm text-muted-foreground">No teams available.</p>}
                  </div>
                </div>
              </div>

              <div className="mt-6 rounded-xl border border-border bg-card p-5">
                <h3 className="text-lg font-semibold">Top Performers</h3>
                <div className="mt-4 grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {data.topPerformers.map((performer) => (
                    <Link
                      key={`${performer.statType}-${performer.playerId}`}
                      to={`/sports/players/${performer.playerId}`}
                      className="rounded-lg border border-border p-3 hover:border-primary transition-colors"
                    >
                      <p className="text-xs uppercase tracking-wide text-muted-foreground">{performer.statType}</p>
                      <p className="font-semibold">{performer.playerName}</p>
                      <p className="text-sm text-primary">{performer.value}</p>
                    </Link>
                  ))}
                  {!data.topPerformers.length && <p className="text-sm text-muted-foreground">No player stats available yet.</p>}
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

export default SportDetailsPage;
