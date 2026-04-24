import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { cricketLiveService } from '@/services/cricketLiveService';
import type { CricketMatchDetails } from '@/types/cricketLive';

export default function CricketMatchDetailsPage() {
  const { matchId } = useParams<{ matchId: string }>();
  const [match, setMatch] = useState<CricketMatchDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!matchId) {
      setError('Invalid match id.');
      setLoading(false);
      return;
    }

    const fetchMatch = async (initial = false) => {
      try {
        if (initial) {
          setLoading(true);
        }

        setError(null);
        const details = await cricketLiveService.getMatchDetails(matchId);
        setMatch(details);
      } catch {
        setError('Unable to load match details right now.');
      } finally {
        if (initial) {
          setLoading(false);
        }
      }
    };

    fetchMatch(true);

    const interval = window.setInterval(() => {
      fetchMatch(false);
    }, 30000);

    return () => window.clearInterval(interval);
  }, [matchId]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="container mx-auto px-4 py-10">
        <div className="mb-6">
          <Link to="/sports/cricket/live" className="text-sm font-semibold text-sky-700 hover:text-sky-900">
            Back to Cricket Dashboard
          </Link>
        </div>

        {loading ? <p className="text-sm text-slate-500">Loading match details...</p> : null}
        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        {!loading && !error && match ? (
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-sky-700">{match.matchType || 'Cricket'}</p>
              <h1 className="text-2xl font-bold text-slate-900">{match.name}</h1>
              <p className="mt-1 text-sm text-slate-500">{match.seriesName || 'Series not provided'}</p>

              <div className="mt-6 grid gap-3 md:grid-cols-2">
                {match.teams.map((team) => (
                  <div key={`${team.name}-${team.inning}`} className="rounded-xl bg-slate-50 p-4">
                    <p className="text-sm font-semibold text-slate-800">{team.name}</p>
                    <p className="text-lg font-bold text-slate-900">{team.scoreText}</p>
                    <p className="text-xs text-slate-500">{team.inning || 'Innings info unavailable'}</p>
                  </div>
                ))}
              </div>

              <div className="mt-6 grid gap-2 text-sm text-slate-700 md:grid-cols-2">
                <p><span className="font-semibold">Status:</span> {match.status}</p>
                <p><span className="font-semibold">Venue:</span> {match.venue || 'TBA'}</p>
                <p><span className="font-semibold">Toss:</span> {[match.tossWinner, match.tossChoice].filter(Boolean).join(' chose ') || 'N/A'}</p>
                <p><span className="font-semibold">Result:</span> {match.result || 'Pending'}</p>
              </div>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-xl font-bold text-slate-900">Scorecard</h2>
              {match.scorecard.length === 0 ? (
                <p className="text-sm text-slate-500">Scorecard is not available yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="px-3 py-2">Innings</th>
                        <th className="px-3 py-2">Runs</th>
                        <th className="px-3 py-2">Wickets</th>
                        <th className="px-3 py-2">Overs</th>
                      </tr>
                    </thead>
                    <tbody>
                      {match.scorecard.map((inning) => (
                        <tr key={inning.inning} className="border-b border-slate-100">
                          <td className="px-3 py-2 font-medium text-slate-800">{inning.inning}</td>
                          <td className="px-3 py-2">{inning.runs}</td>
                          <td className="px-3 py-2">{inning.wickets}</td>
                          <td className="px-3 py-2">{inning.overs}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>
        ) : null}
      </main>

      <Footer />
    </div>
  );
}
