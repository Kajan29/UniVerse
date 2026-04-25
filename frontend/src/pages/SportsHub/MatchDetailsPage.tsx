import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarDays, Clock3, MapPin, Shield, Trophy } from 'lucide-react';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { SectionHeading, SectionLabel } from '@/components/landing/SectionComponents';
import StatsList from '@/components/SportsHub/StatsList';
import { sportsHubService } from '@/services/sportsHubService';
import type { MatchDetails } from '@/types/sportsHub';

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

const MatchDetailsPage = () => {
  const { matchId } = useParams<{ matchId: string }>();
  const [data, setData] = useState<MatchDetails | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!matchId) return;

    const load = async () => {
      try {
        setLoading(true);
        setData(await sportsHubService.getMatchDetails(Number(matchId)));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [matchId]);

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f7fbff_0%,#fff_18%,#fff7f0_100%)]">
      <Navbar />
      <section className="py-16">
        <div className="container mx-auto px-4">
          <SectionLabel label="Match Details" />
          {loading ? (
            <p className="text-muted-foreground">Loading match details...</p>
          ) : !data ? (
            <p className="text-muted-foreground">Match not found.</p>
          ) : (
            <>
              <div className="overflow-hidden rounded-[2rem] border border-white/60 bg-[linear-gradient(135deg,#101828_0%,#1d4f91_52%,#ef7d1a_100%)] p-8 text-white shadow-[0_28px_80px_rgba(16,24,40,0.24)]">
                <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                  <div className="max-w-3xl">
                    <p className="text-xs font-semibold uppercase tracking-[0.35em] text-orange-200">{data.sportName}</p>
                    <SectionHeading className="mt-3 text-white">
                      {data.teamAName} vs {data.teamBName}
                    </SectionHeading>
                    <p className="mt-3 text-base text-slate-100 md:text-lg">
                      Full score, captains, venue, match time and player-by-player stat summary.
                    </p>
                  </div>

                  <div className="rounded-[1.5rem] border border-white/20 bg-white/10 px-6 py-5 backdrop-blur">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-200">Scoreboard</p>
                    <p className="mt-3 text-4xl font-bold">{data.teamAScore} - {data.teamBScore}</p>
                    <p className="mt-2 text-sm font-medium text-orange-100">Winner: {data.winner || 'Draw'}</p>
                  </div>
                </div>

                <div className="mt-6 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
                  <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-200">Date</p>
                    <p className="mt-2 text-sm font-semibold">{formatDateTime(data.matchDate)}</p>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-200">Venue</p>
                    <p className="mt-2 text-sm font-semibold">{data.venue || 'Venue not set'}</p>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-200">Captains</p>
                    <p className="mt-2 text-sm font-semibold">{data.teamACaptain} / {data.teamBCaptain}</p>
                  </div>
                  <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-200">Duration</p>
                    <p className="mt-2 text-sm font-semibold">{data.durationLabel}</p>
                  </div>
                </div>
              </div>

              <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(320px,0.85fr)]">
                <div className="rounded-[1.75rem] border border-[#dbe7f7] bg-white/95 p-6 shadow-[0_18px_45px_rgba(28,79,145,0.08)]">
                  <h3 className="text-2xl font-semibold text-slate-900">Player Performance Stats</h3>
                  <p className="mt-1 text-sm text-slate-500">Every player who has saved stats in this match.</p>

                  <div className="mt-6 space-y-4">
                    {data.playerPerformances.map((player) => (
                      <div
                        key={player.playerId}
                        className="rounded-[1.35rem] border border-[#e4edf8] bg-[linear-gradient(180deg,#fff_0%,#f8fbff_100%)] p-5 transition-all hover:-translate-y-1 hover:shadow-[0_18px_30px_rgba(38,93,155,0.10)]"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <Link to={`/sports/players/${player.playerId}`} className="text-lg font-semibold text-blue-700 hover:underline">
                              {player.playerName}
                            </Link>
                            <p className="mt-1 text-sm text-slate-500">
                              {player.teamName} | {player.role}
                            </p>
                          </div>
                          <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                            Player #{player.playerId}
                          </span>
                        </div>

                        <div className="mt-4">
                          <StatsList stats={player.stats} />
                        </div>
                      </div>
                    ))}
                    {!data.playerPerformances.length && <p className="text-sm text-muted-foreground">No stats captured for this match.</p>}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="rounded-[1.75rem] border border-[#f2e2d2] bg-[linear-gradient(180deg,#fff_0%,#fff8f1_100%)] p-6 shadow-[0_18px_45px_rgba(239,125,26,0.08)]">
                    <div className="flex items-center gap-3">
                      <div className="rounded-2xl bg-orange-100 p-3 text-orange-700">
                        <Trophy size={22} />
                      </div>
                      <div>
                        <h3 className="text-2xl font-semibold text-slate-900">Match Summary</h3>
                        <p className="mt-1 text-sm text-slate-500">Core information for quick review.</p>
                      </div>
                    </div>

                    <div className="mt-5 grid gap-3 text-sm text-slate-600">
                      <div className="rounded-2xl bg-white px-4 py-3">
                        <p className="inline-flex items-center gap-2 font-medium"><CalendarDays size={14} /> {formatDateTime(data.matchDate)}</p>
                      </div>
                      <div className="rounded-2xl bg-white px-4 py-3">
                        <p className="inline-flex items-center gap-2 font-medium"><MapPin size={14} /> {data.venue || 'Venue not set'}</p>
                      </div>
                      <div className="rounded-2xl bg-white px-4 py-3">
                        <p className="inline-flex items-center gap-2 font-medium"><Clock3 size={14} /> {data.durationLabel}</p>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[1.75rem] border border-[#dbe7f7] bg-white/95 p-6 shadow-[0_18px_45px_rgba(28,79,145,0.08)]">
                    <h3 className="text-2xl font-semibold text-slate-900">Team Leaders</h3>
                    <div className="mt-5 space-y-3">
                      <div className="rounded-[1.2rem] border border-[#e1ebf7] bg-[#f8fbff] p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{data.teamAName}</p>
                        <p className="mt-2 inline-flex items-center gap-2 font-semibold text-slate-900"><Shield size={14} /> Captain: {data.teamACaptain}</p>
                      </div>
                      <div className="rounded-[1.2rem] border border-[#e1ebf7] bg-[#f8fbff] p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">{data.teamBName}</p>
                        <p className="mt-2 inline-flex items-center gap-2 font-semibold text-slate-900"><Shield size={14} /> Captain: {data.teamBCaptain}</p>
                      </div>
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

export default MatchDetailsPage;
