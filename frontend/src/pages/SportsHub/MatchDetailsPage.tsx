import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CalendarDays, MapPin, Shield } from 'lucide-react';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { SectionHeading, SectionLabel } from '@/components/landing/SectionComponents';
import StatsList from '@/components/SportsHub/StatsList';
import { sportsHubService } from '@/services/sportsHubService';
import type { MatchDetails } from '@/types/sportsHub';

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
    <div className="min-h-screen bg-background">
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
              <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-slate-800 to-blue-900 p-6 text-white shadow-xl shadow-slate-300">
                <SectionHeading>{data.teamAName} vs {data.teamBName}</SectionHeading>
                <div className="mt-4 grid gap-3 text-sm text-slate-200 md:grid-cols-2">
                  <p className="inline-flex items-center gap-1.5"><CalendarDays size={14} /> {new Date(data.matchDate).toLocaleString()}</p>
                  <p className="inline-flex items-center gap-1.5"><MapPin size={14} /> {data.venue || 'Venue not set'}</p>
                  <p className="inline-flex items-center gap-1.5"><Shield size={14} /> {data.teamAName} Captain: {data.teamACaptain}</p>
                  <p className="inline-flex items-center gap-1.5"><Shield size={14} /> {data.teamBName} Captain: {data.teamBCaptain}</p>
                </div>
                <div className="mt-4 inline-flex rounded-full border border-slate-300/50 bg-white/10 px-4 py-1.5 text-sm font-semibold">
                  Score: {data.teamAScore} - {data.teamBScore} | Winner: {data.winner || 'Draw'}
                </div>
              </div>

              <div className="mt-8 rounded-xl border border-border bg-card p-5">
                <h3 className="text-lg font-semibold">Player Performance Stats</h3>
                <div className="mt-4 space-y-4">
                  {data.playerPerformances.map((player) => (
                    <div key={player.playerId} className="rounded-lg border border-border p-4 hover:bg-slate-50/40 transition-colors">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <Link to={`/sports/players/${player.playerId}`} className="font-semibold text-primary hover:underline">
                            {player.playerName}
                          </Link>
                          <p className="text-sm text-muted-foreground">{player.teamName} • {player.role}</p>
                        </div>
                      </div>
                      <div className="mt-3">
                        <StatsList stats={player.stats} />
                      </div>
                    </div>
                  ))}
                  {!data.playerPerformances.length && <p className="text-sm text-muted-foreground">No stats captured for this match.</p>}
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
