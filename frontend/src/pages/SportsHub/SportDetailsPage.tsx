import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarDays, Clock3, MapPin, Shield, Trophy, Users } from 'lucide-react';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { SectionHeading, SectionLabel } from '@/components/landing/SectionComponents';
import { sportsHubService } from '@/services/sportsHubService';
import type { SportDetails } from '@/types/sportsHub';

const normalizeParticipants = (participants: SportDetails['matches'][number]['participants'] | string[] | undefined) =>
  (participants ?? []).map((participant, index) =>
    typeof participant === 'string'
      ? {
          playerId: index,
          playerName: participant,
          teamId: 0,
          teamName: '',
          role: '',
        }
      : participant,
  );

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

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
    <div className="min-h-screen bg-[linear-gradient(180deg,#fffaf5_0%,#fff_18%,#fff8ef_100%)]">
      <Navbar />
      <section className="relative overflow-hidden py-16">
        <div className="absolute inset-x-0 top-0 h-64 bg-[radial-gradient(circle_at_top_left,rgba(255,140,0,0.18),transparent_38%),radial-gradient(circle_at_top_right,rgba(10,132,255,0.18),transparent_36%)]" />
        <div className="container relative mx-auto px-4">
          <SectionLabel label="Sport Details" />
          {loading ? (
            <p className="text-muted-foreground">Loading...</p>
          ) : error ? (
            <p className="text-red-500">{error}</p>
          ) : !data ? (
            <p className="text-muted-foreground">Sport not found.</p>
          ) : (
            <>
              <div className="overflow-hidden rounded-[2rem] border border-white/60 bg-[linear-gradient(135deg,#0f2844_0%,#1f56a6_50%,#149fba_100%)] p-8 text-white shadow-[0_30px_80px_rgba(15,40,68,0.22)]">
                <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                  <div className="max-w-3xl">
                    <p className="text-xs font-semibold uppercase tracking-[0.35em] text-orange-200">UniVerse Sports Hub</p>
                    <SectionHeading className="mt-3 text-white">
                      <span className="mr-3 text-4xl">{data.icon}</span>
                      {data.sportName}
                    </SectionHeading>
                    <p className="mt-3 max-w-2xl text-base text-blue-50/90 md:text-lg">
                      Team details, who played, score, venue, match date, and available student stats in one screen.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-2xl border border-white/20 bg-white/10 px-5 py-4 backdrop-blur">
                      <p className="text-xs uppercase tracking-[0.2em] text-blue-100">Matches</p>
                      <p className="mt-2 text-3xl font-bold">{data.totalMatchesPlayed}</p>
                    </div>
                    <div className="rounded-2xl border border-white/20 bg-white/10 px-5 py-4 backdrop-blur">
                      <p className="text-xs uppercase tracking-[0.2em] text-blue-100">Teams</p>
                      <p className="mt-2 text-3xl font-bold">{data.totalTeams ?? data.teams.length}</p>
                    </div>
                    <div className="rounded-2xl border border-white/20 bg-white/10 px-5 py-4 backdrop-blur">
                      <p className="text-xs uppercase tracking-[0.2em] text-blue-100">Students</p>
                      <p className="mt-2 text-3xl font-bold">{data.totalStudents ?? data.teams.reduce((sum, team) => sum + (team.memberCount ?? 0), 0)}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.85fr)]">
                <div className="rounded-[1.75rem] border border-[#f0dfcc] bg-white/90 p-6 shadow-[0_18px_45px_rgba(210,130,45,0.08)]">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-2xl font-semibold text-slate-900">All Matches</h3>
                      <p className="mt-1 text-sm text-slate-500">Every played match, students involved, score and venue.</p>
                    </div>
                    <div className="rounded-full bg-orange-50 px-4 py-2 text-sm font-semibold text-orange-600">
                      {data.matches.length} listed
                    </div>
                  </div>

                  <div className="mt-6 space-y-4">
                    {data.matches.map((match) => {
                      const participants = normalizeParticipants(match.participants as any);
                      const matchCardClassName = "block rounded-[1.5rem] border border-[#f1e3d5] bg-[linear-gradient(180deg,#fff_0%,#fff9f3_100%)] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-orange-200 hover:shadow-[0_18px_35px_rgba(209,125,45,0.12)]";
                      const content = (
                        <>
                          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                            <div className="space-y-3">
                              <div className="flex flex-wrap items-center gap-3">
                                <p className="text-xl font-semibold text-slate-900">
                                  {match.teamAName} vs {match.teamBName}
                                </p>
                                <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-semibold text-orange-700">
                                  {match.teamAScore} - {match.teamBScore}
                                </span>
                              </div>

                              <div className="grid gap-2 text-sm text-slate-600 md:grid-cols-2">
                                <p className="inline-flex items-center gap-2"><Shield size={14} /> {match.teamACaptain} / {match.teamBCaptain}</p>
                                <p className="inline-flex items-center gap-2"><CalendarDays size={14} /> {formatDateTime(match.matchDate)}</p>
                                <p className="inline-flex items-center gap-2"><MapPin size={14} /> {match.venue || 'Venue not set'}</p>
                                <p className="inline-flex items-center gap-2"><Clock3 size={14} /> {match.durationLabel ?? 'Not recorded'}</p>
                              </div>
                            </div>

                            <div className="min-w-[170px] rounded-2xl bg-slate-900 px-4 py-3 text-white">
                              <p className="text-xs uppercase tracking-[0.2em] text-slate-300">Winner</p>
                              <p className="mt-2 text-base font-semibold">{match.winner || 'Draw'}</p>
                            </div>
                          </div>

                          {!!participants.length && (
                            <div className="mt-4">
                              <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                                <Users size={12} /> Played By
                              </div>
                              <div className="flex flex-wrap gap-2">
                                {participants.map((participant) => (
                                  <span
                                    key={`${match.id}-${participant.playerId}-${participant.playerName}`}
                                    className="rounded-full border border-blue-100 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700"
                                  >
                                    {participant.playerName}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      );

                      return match.hasDetails ? (
                        <Link to={`/sports/matches/${match.id}`} key={match.id} className={matchCardClassName}>
                          {content}
                        </Link>
                      ) : (
                        <div key={match.id} className={matchCardClassName}>
                          {content}
                        </div>
                      );
                    })}
                    {!data.matches.length && <p className="text-sm text-muted-foreground">No matches available.</p>}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="rounded-[1.75rem] border border-[#f0dfcc] bg-white/95 p-6 shadow-[0_18px_45px_rgba(16,40,68,0.08)]">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-2xl font-semibold text-slate-900">Teams</h3>
                        <p className="mt-1 text-sm text-slate-500">Full roster summary for each team.</p>
                      </div>
                      <Link to={`/sports/${data.sportId}/teams`} className="text-sm font-semibold text-orange-600 hover:underline">
                        View all teams
                      </Link>
                    </div>

                    <div className="mt-5 space-y-3">
                      {data.teams.map((team) => {
                        const members = team.members ?? [];

                        return (
                          <div
                            key={team.teamId}
                            className="block rounded-[1.25rem] border border-[#f2e5d7] bg-[#fffaf5] p-4 transition-all hover:border-orange-200 hover:bg-white"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="text-lg font-semibold text-slate-900">{team.teamName}</p>
                                <p className="mt-1 text-sm text-slate-500">Captain: {team.captainName}</p>
                              </div>
                              <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                                {team.wins}W/{team.losses}L
                              </span>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
                              <span className="rounded-full bg-orange-50 px-3 py-1 font-medium text-orange-700">{team.memberCount} students</span>
                              <span className="rounded-full bg-blue-50 px-3 py-1 font-medium text-blue-700">{team.matchesPlayed} matches</span>
                            </div>

                            {!!members.length && (
                              <div className="mt-4 rounded-2xl border border-[#efe2d5] bg-white/80 p-3">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">Students & Positions</p>
                                <div className="mt-3 space-y-2">
                                  {members.map((member) => (
                                    <div key={`${team.teamId}-${member.playerId}`} className="flex items-center justify-between gap-3 text-sm">
                                      <span className="font-medium text-slate-800">{member.playerName}</span>
                                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                                        {member.role}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                      {!data.teams.length && <p className="text-sm text-muted-foreground">No teams available.</p>}
                    </div>
                  </div>

                  <div className="rounded-[1.75rem] border border-[#f0dfcc] bg-[linear-gradient(180deg,#fff_0%,#fff7ef_100%)] p-6 shadow-[0_18px_45px_rgba(210,130,45,0.08)]">
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl bg-orange-100 p-3 text-orange-600">
                        <Trophy size={22} />
                      </div>
                      <div>
                        <h3 className="text-2xl font-semibold text-slate-900">Top Performers</h3>
                        <p className="mt-1 text-sm text-slate-500">Best stat leaders across this sport.</p>
                      </div>
                    </div>

                    <div className="mt-5 space-y-3">
                      {data.topPerformers.map((performer) => (
                        <Link
                          key={`${performer.statType}-${performer.playerId}`}
                          to={`/sports/players/${performer.playerId}`}
                          className="flex items-center justify-between gap-3 rounded-[1.15rem] border border-[#f2e2d2] bg-white px-4 py-3 transition-colors hover:border-orange-200"
                        >
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-400">{performer.statType}</p>
                            <p className="mt-1 font-semibold text-slate-900">{performer.playerName}</p>
                          </div>
                          <span className="rounded-full bg-orange-100 px-3 py-1 text-sm font-semibold text-orange-700">
                            {performer.value}
                          </span>
                        </Link>
                      ))}
                      {!data.topPerformers.length && <p className="text-sm text-muted-foreground">No player stats available yet.</p>}
                    </div>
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

export default SportDetailsPage;
