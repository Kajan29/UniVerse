import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarDays, MapPin, Shield, Swords, Trophy, Users } from 'lucide-react';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { SectionHeading, SectionLabel } from '@/components/landing/SectionComponents';
import StatsList from '@/components/SportsHub/StatsList';
import { sportsHubService } from '@/services/sportsHubService';
import type { TeamDetails } from '@/types/sportsHub';

const formatDate = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' })
    : 'No match yet';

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
    <div className="min-h-screen bg-[linear-gradient(180deg,#fff8ef_0%,#ffffff_20%,#fffaf6_100%)]">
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
              <div className="overflow-hidden rounded-[2rem] border border-white/60 bg-[linear-gradient(135deg,#153b67_0%,#0f6f77_52%,#55a630_100%)] p-8 text-white shadow-[0_30px_80px_rgba(17,59,103,0.22)]">
                <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                  <div className="max-w-3xl">
                    <p className="text-xs font-semibold uppercase tracking-[0.35em] text-emerald-100">Team Overview</p>
                    <SectionHeading className="mt-3 text-white">{data.teamName}</SectionHeading>
                    <p className="mt-3 text-base text-emerald-50/90 md:text-lg">
                      Captain, student roster, total matches, recent history and every available performance stat together.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-2xl border border-white/20 bg-white/10 px-5 py-4 backdrop-blur">
                      <p className="text-xs uppercase tracking-[0.2em] text-emerald-100">Sport</p>
                      <p className="mt-2 text-lg font-semibold">{data.sportName}</p>
                    </div>
                    <div className="rounded-2xl border border-white/20 bg-white/10 px-5 py-4 backdrop-blur">
                      <p className="text-xs uppercase tracking-[0.2em] text-emerald-100">Captain</p>
                      <p className="mt-2 text-lg font-semibold">{data.captainName}</p>
                    </div>
                    <div className="rounded-2xl border border-white/20 bg-white/10 px-5 py-4 backdrop-blur">
                      <p className="text-xs uppercase tracking-[0.2em] text-emerald-100">Students</p>
                      <p className="mt-2 text-3xl font-bold">{data.totalMembers}</p>
                    </div>
                    <div className="rounded-2xl border border-white/20 bg-white/10 px-5 py-4 backdrop-blur">
                      <p className="text-xs uppercase tracking-[0.2em] text-emerald-100">Record</p>
                      <p className="mt-2 text-3xl font-bold">{data.wins}/{data.losses}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.85fr)]">
                <div className="rounded-[1.75rem] border border-[#deeadf] bg-white/95 p-6 shadow-[0_18px_45px_rgba(25,80,58,0.08)]">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-2xl font-semibold text-slate-900">Students in This Team</h3>
                      <p className="mt-1 text-sm text-slate-500">Each player with role, match count and stat summary.</p>
                    </div>
                    <div className="rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-700">
                      <Users className="mr-2 inline h-4 w-4" />
                      {data.totalMembers} members
                    </div>
                  </div>

                  <div className="mt-6 grid gap-4 md:grid-cols-2">
                    {data.members.map((member) => (
                      <div
                        key={member.playerId}
                        className="rounded-[1.5rem] border border-[#e2eee5] bg-[linear-gradient(180deg,#fff_0%,#f7fdf9_100%)] p-5 transition-all hover:-translate-y-1 hover:shadow-[0_18px_32px_rgba(45,110,83,0.10)]"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <Link to={`/sports/players/${member.playerId}`} className="text-lg font-semibold text-emerald-700 hover:underline">
                              {member.playerName}
                            </Link>
                            <p className="mt-1 text-sm text-slate-500">Role: {member.role}</p>
                          </div>
                          <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                            {member.matchesPlayed} matches
                          </span>
                        </div>

                        <div className="mt-4 grid gap-2 text-sm text-slate-600">
                          <p className="inline-flex items-center gap-2"><Shield size={14} /> Team: {data.teamName}</p>
                          <p className="inline-flex items-center gap-2"><CalendarDays size={14} /> Last played: {formatDate(member.lastPlayedAt)}</p>
                        </div>

                        <div className="mt-4">
                          <StatsList stats={member.aggregatedStats} emptyLabel="No aggregated stats yet." />
                        </div>
                      </div>
                    ))}
                    {!data.members.length && <p className="text-sm text-muted-foreground">No members found for this team.</p>}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="rounded-[1.75rem] border border-[#deeadf] bg-white/95 p-6 shadow-[0_18px_45px_rgba(25,80,58,0.08)]">
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl bg-emerald-100 p-3 text-emerald-700">
                        <Trophy size={22} />
                      </div>
                      <div>
                        <h3 className="text-2xl font-semibold text-slate-900">Quick Record</h3>
                        <p className="mt-1 text-sm text-slate-500">Simple summary for students to scan fast.</p>
                      </div>
                    </div>

                    <div className="mt-5 grid gap-3">
                      <div className="rounded-2xl bg-[#f7fdf8] px-4 py-3">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Matches Played</p>
                        <p className="mt-2 text-2xl font-bold text-slate-900">{data.matchesPlayed}</p>
                      </div>
                      <div className="rounded-2xl bg-[#f7fdf8] px-4 py-3">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Wins</p>
                        <p className="mt-2 text-2xl font-bold text-emerald-700">{data.wins}</p>
                      </div>
                      <div className="rounded-2xl bg-[#fff7f5] px-4 py-3">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Losses</p>
                        <p className="mt-2 text-2xl font-bold text-orange-600">{data.losses}</p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[1.75rem] border border-[#deeadf] bg-[linear-gradient(180deg,#fff_0%,#f8fcff_100%)] p-6 shadow-[0_18px_45px_rgba(25,80,58,0.08)]">
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl bg-blue-100 p-3 text-blue-700">
                        <Swords size={22} />
                      </div>
                      <div>
                        <h3 className="text-2xl font-semibold text-slate-900">Match History</h3>
                        <p className="mt-1 text-sm text-slate-500">When, where and against whom this team played.</p>
                      </div>
                    </div>

                    <div className="mt-5 space-y-3">
                      {data.matchHistory.map((match) => {
                        const cardClassName = "block rounded-[1.25rem] border border-[#dbe8f7] bg-white px-4 py-4 transition-all hover:border-blue-200 hover:shadow-[0_16px_28px_rgba(51,111,179,0.10)]";
                        const content = (
                          <>
                            <div className="flex items-center justify-between gap-3">
                              <p className="font-semibold text-slate-900">vs {match.opponent}</p>
                              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                match.result === 'Win'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : match.result === 'Loss'
                                    ? 'bg-orange-100 text-orange-700'
                                    : 'bg-slate-100 text-slate-700'
                              }`}>
                                {match.result}
                              </span>
                            </div>
                            <p className="mt-2 text-sm text-slate-600">
                              Score: {match.teamScore} - {match.opponentScore}
                            </p>
                            <div className="mt-3 grid gap-2 text-xs text-slate-500">
                              <p className="inline-flex items-center gap-2"><CalendarDays size={12} /> {formatDate(match.matchDate)}</p>
                              <p className="inline-flex items-center gap-2"><MapPin size={12} /> {match.venue || 'Venue not set'}</p>
                            </div>
                          </>
                        );

                        return match.hasDetails ? (
                          <Link key={match.matchId} to={`/sports/matches/${match.matchId}`} className={cardClassName}>
                            {content}
                          </Link>
                        ) : (
                          <div key={match.matchId} className={cardClassName}>
                            {content}
                          </div>
                        );
                      })}
                      {!data.matchHistory.length && <p className="text-sm text-muted-foreground">No match history available yet.</p>}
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

export default TeamDetailsPage;
