import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { SectionHeading, SectionLabel } from '@/components/landing/SectionComponents';
import StatsList from '@/components/SportsHub/StatsList';
import { sportsHubService } from '@/services/sportsHubService';
import type { PlayerPerformanceSummary } from '@/types/sportsHub';

const PlayerPerformancePage = () => {
  const { playerId } = useParams<{ playerId: string }>();
  const [data, setData] = useState<PlayerPerformanceSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!playerId) return;

    const load = async () => {
      try {
        setLoading(true);
        setData(await sportsHubService.getPlayerPerformance(Number(playerId)));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [playerId]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <section className="py-16">
        <div className="container mx-auto px-4">
          <SectionLabel label="Player Performance" />
          {loading || !data ? (
            <p className="text-muted-foreground">Loading performance...</p>
          ) : (
            <>
              <SectionHeading>{data.playerName}</SectionHeading>
              <p className="mt-2 text-muted-foreground">
                {data.teamName} • {data.sportName} • {data.role}
              </p>

              <div className="mt-6 rounded-xl border border-border bg-card p-5">
                <h3 className="text-lg font-semibold">Aggregated Stats</h3>
                <div className="mt-3">
                  <StatsList stats={data.aggregatedStats} emptyLabel="No aggregated stats available." />
                </div>
              </div>

              <div className="mt-6 rounded-xl border border-border bg-card p-5">
                <h3 className="text-lg font-semibold">Match-wise Performance</h3>
                <div className="mt-4 space-y-3">
                  {data.matchWisePerformance.map((entry) => (
                    <div key={entry.matchId} className="rounded-lg border border-border p-4">
                      <p className="font-medium">{entry.matchLabel}</p>
                      <p className="text-sm text-muted-foreground">
                        Opponent: {entry.opponent} • {new Date(entry.matchDate).toLocaleDateString()}
                      </p>
                      <div className="mt-3">
                        <StatsList stats={entry.stats} />
                      </div>
                    </div>
                  ))}
                  {!data.matchWisePerformance.length && <p className="text-sm text-muted-foreground">No match-wise stats available.</p>}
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

export default PlayerPerformancePage;
