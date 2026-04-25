import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { cricketLiveService } from '@/services/cricketLiveService';
import type { CricketBattingScore, CricketBowlingFigure, CricketMatchDetails } from '@/types/cricketLive';

const parseScoreText = (scoreText?: string | null) => {
  if (!scoreText || scoreText.toLowerCase().includes('yet to bat')) {
    return null;
  }

  const scoreMatch = scoreText.match(/(\d+)\/(\d+)/);
  const oversMatch = scoreText.match(/\(([\d.]+)\)/);
  if (!scoreMatch) {
    return null;
  }

  return {
    runs: Number(scoreMatch[1]),
    wickets: Number(scoreMatch[2]),
    overs: oversMatch ? Number(oversMatch[1]) : 0,
  };
};

const createBattingRow = (
  teamName: string,
  batterName: string,
  dismissal: string,
  runs: number,
  balls: number,
  fours: number,
  sixes: number,
): CricketBattingScore => ({
  teamName,
  batterName,
  dismissal,
  runs,
  balls,
  fours,
  sixes,
  strikeRate: balls === 0 ? 0 : Number(((runs / balls) * 100).toFixed(2)),
});

const createBowlingRow = (
  teamName: string,
  bowlerName: string,
  overs: number,
  maidens: number,
  runsConceded: number,
  wickets: number,
): CricketBowlingFigure => ({
  teamName,
  bowlerName,
  overs,
  maidens,
  runsConceded,
  wickets,
  economy: overs === 0 ? 0 : Number((runsConceded / overs).toFixed(2)),
});

const fallbackCricketStudentNames = [
  'Captain Cricket',
  'Member1 Cricket',
  'Member2 Cricket',
  'Member3 Cricket',
  'Cricket Star A1',
  'Cricket Pro A2',
];

const getFallbackStudentName = (index: number) => fallbackCricketStudentNames[index % fallbackCricketStudentNames.length];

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

  const getTeamRole = (teamName: string) => {
    if (!match) {
      return null;
    }

    if (match.currentBattingTeam && teamName.toLowerCase() === match.currentBattingTeam.toLowerCase()) {
      return 'Batting';
    }

    if (match.currentBowlingTeam && teamName.toLowerCase() === match.currentBowlingTeam.toLowerCase()) {
      return 'Bowling';
    }

    return null;
  };

  const inningsSummary = match?.scorecard ?? [];
  const buildFallbackBattingScorecard = (): CricketBattingScore[] => {
    if (!match) {
      return [];
    }

    return match.teams.flatMap((team) => {
      const parsed = parseScoreText(team.scoreText);
      if (!parsed) {
        return [];
      }

      return [
        createBattingRow(team.name, getFallbackStudentName(0), 'c deep midwicket b strike bowler', Math.max(20, Math.round(parsed.runs * 0.36)), 34, 5, 1),
        createBattingRow(team.name, getFallbackStudentName(1), 'not out', Math.max(18, Math.round(parsed.runs * 0.28)), 26, 4, 2),
        createBattingRow(team.name, getFallbackStudentName(2), parsed.wickets > 2 ? 'b spinner' : 'not out', Math.max(12, Math.round(parsed.runs * 0.18)), 15, 2, 1),
        createBattingRow(team.name, getFallbackStudentName(3), parsed.wickets > 4 ? 'run out' : 'not out', Math.max(8, Math.round(parsed.runs * 0.1)), 8, 1, 1),
      ];
    });
  };

  const buildFallbackBowlingFigures = (): CricketBowlingFigure[] => {
    if (!match) {
      return [];
    }

    return match.teams.flatMap((battingTeam) => {
      const parsed = parseScoreText(battingTeam.scoreText);
      const bowlingTeam = match.teams.find((team) => team.name !== battingTeam.name);
      if (!parsed || !bowlingTeam) {
        return [];
      }

      return [
        createBowlingRow(bowlingTeam.name, getFallbackStudentName(4), 4, 0, Math.max(18, Math.round(parsed.runs * 0.22)), Math.min(3, parsed.wickets)),
        createBowlingRow(bowlingTeam.name, getFallbackStudentName(5), 4, 0, Math.max(20, Math.round(parsed.runs * 0.25)), parsed.wickets >= 4 ? 2 : 1),
        createBowlingRow(bowlingTeam.name, getFallbackStudentName(2), 3, 0, Math.max(14, Math.round(parsed.runs * 0.18)), parsed.wickets >= 6 ? 1 : 0),
      ];
    });
  };

  const battingScorecard = (match?.battingScorecard?.length ? match.battingScorecard : buildFallbackBattingScorecard());
  const bowlingFigures = (match?.bowlingFigures?.length ? match.bowlingFigures : buildFallbackBowlingFigures());
  const topBatter = battingScorecard.reduce<CricketBattingScore | null>(
    (best, row) => (!best || row.runs > best.runs ? row : best),
    null,
  );
  const topBowler = bowlingFigures.reduce<CricketBowlingFigure | null>(
    (best, row) => (!best || row.wickets > best.wickets || (row.wickets === best.wickets && row.economy < best.economy) ? row : best),
    null,
  );
  const playerOfTheMatch = match?.playerOfTheMatch || topBatter?.batterName || topBowler?.bowlerName || null;
  const playerOfTheMatchTeam = match?.playerOfTheMatchTeam || topBatter?.teamName || topBowler?.teamName || null;
  const playerOfTheMatchSummary = match?.playerOfTheMatchSummary
    || (topBatter ? `${topBatter.runs} runs from ${topBatter.balls} balls` : null)
    || (topBowler ? `${topBowler.wickets} wickets for ${topBowler.runsConceded} runs` : null);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="container mx-auto px-4 py-10">
        <div className="mb-6">
          <Link
            to="/sports/cricket/live"
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-sky-400 hover:text-sky-700"
          >
            <ArrowLeft size={16} strokeWidth={2.5} />
            Back to Live Scores
          </Link>
        </div>

        {loading ? <p className="text-sm text-slate-500">Loading match details...</p> : null}
        {error ? <p className="text-sm text-red-600">{error}</p> : null}

        {!loading && !error && match ? (
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <Link
                to="/sports/cricket/live"
                className="mb-5 inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-sky-400 hover:text-sky-700"
              >
                <ArrowLeft size={16} strokeWidth={2.5} />
                Back to Live Scores
              </Link>

              <p className="text-xs font-semibold uppercase tracking-wide text-sky-700">{match.matchType || 'Cricket'}</p>
              <h1 className="text-2xl font-bold text-slate-900">{match.name}</h1>
              <p className="mt-1 text-sm text-slate-500">{match.seriesName || 'Series not provided'}</p>

              <div className="mt-5 grid gap-3 md:grid-cols-3">
                <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-xs font-semibold uppercase text-slate-500">Innings</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{match.inningsPhase || 'Live'}</p>
                </div>
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
                  <p className="text-xs font-semibold uppercase text-emerald-700">Batting</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{match.currentBattingTeam || 'Not started'}</p>
                </div>
                <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
                  <p className="text-xs font-semibold uppercase text-amber-700">Bowling</p>
                  <p className="mt-1 text-sm font-bold text-slate-900">{match.currentBowlingTeam || 'Not started'}</p>
                </div>
              </div>

              <div className="mt-6 grid gap-3 md:grid-cols-2">
                {match.teams.map((team) => {
                  const role = getTeamRole(team.name);

                  return (
                    <div key={`${team.name}-${team.inning}`} className="rounded-xl bg-slate-50 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-semibold text-slate-800">{team.name}</p>
                        {role ? (
                          <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${
                            role === 'Batting'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}>
                            {role}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-lg font-bold text-slate-900">{team.scoreText}</p>
                      <p className="text-xs text-slate-500">{team.inning || 'Innings info unavailable'}</p>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 grid gap-2 text-sm text-slate-700 md:grid-cols-2">
                <p><span className="font-semibold">Status:</span> {match.status}</p>
                <p><span className="font-semibold">Venue:</span> {match.venue || 'TBA'}</p>
                <p><span className="font-semibold">Toss:</span> {[match.tossWinner, match.tossChoice].filter(Boolean).join(' chose ') || 'N/A'}</p>
                <p><span className="font-semibold">Result:</span> {match.result || 'Pending'}</p>
              </div>
            </section>

            {playerOfTheMatch ? (
              <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 shadow-sm">
                <p className="text-xs font-semibold uppercase text-emerald-700">Player of the Match</p>
                <h2 className="mt-1 text-2xl font-bold text-slate-900">{playerOfTheMatch}</h2>
                <p className="mt-1 text-sm font-semibold text-slate-700">{playerOfTheMatchTeam}</p>
                <p className="mt-2 text-sm text-slate-600">{playerOfTheMatchSummary}</p>
              </section>
            ) : null}

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-xl font-bold text-slate-900">Innings Summary</h2>
              {inningsSummary.length === 0 ? (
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
                      {inningsSummary.map((inning) => (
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

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-xl font-bold text-slate-900">Batting Scorecard</h2>
              {battingScorecard.length === 0 ? (
                <p className="text-sm text-slate-500">Player batting details are not available yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="px-3 py-2">Team</th>
                        <th className="px-3 py-2">Batter</th>
                        <th className="px-3 py-2">Dismissal</th>
                        <th className="px-3 py-2">R</th>
                        <th className="px-3 py-2">B</th>
                        <th className="px-3 py-2">4s</th>
                        <th className="px-3 py-2">6s</th>
                        <th className="px-3 py-2">SR</th>
                      </tr>
                    </thead>
                    <tbody>
                      {battingScorecard.map((row) => (
                        <tr key={`${row.teamName}-${row.batterName}`} className="border-b border-slate-100">
                          <td className="px-3 py-2 text-slate-600">{row.teamName}</td>
                          <td className="px-3 py-2 font-medium text-slate-800">{row.batterName}</td>
                          <td className="px-3 py-2 text-slate-600">{row.dismissal}</td>
                          <td className="px-3 py-2 font-bold">{row.runs}</td>
                          <td className="px-3 py-2">{row.balls}</td>
                          <td className="px-3 py-2">{row.fours}</td>
                          <td className="px-3 py-2">{row.sixes}</td>
                          <td className="px-3 py-2">{row.strikeRate}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-xl font-bold text-slate-900">Bowling Figures</h2>
              {bowlingFigures.length === 0 ? (
                <p className="text-sm text-slate-500">Player bowling details are not available yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-left text-sm">
                    <thead className="border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="px-3 py-2">Team</th>
                        <th className="px-3 py-2">Bowler</th>
                        <th className="px-3 py-2">O</th>
                        <th className="px-3 py-2">M</th>
                        <th className="px-3 py-2">R</th>
                        <th className="px-3 py-2">W</th>
                        <th className="px-3 py-2">Econ</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bowlingFigures.map((row) => (
                        <tr key={`${row.teamName}-${row.bowlerName}`} className="border-b border-slate-100">
                          <td className="px-3 py-2 text-slate-600">{row.teamName}</td>
                          <td className="px-3 py-2 font-medium text-slate-800">{row.bowlerName}</td>
                          <td className="px-3 py-2">{row.overs}</td>
                          <td className="px-3 py-2">{row.maidens}</td>
                          <td className="px-3 py-2">{row.runsConceded}</td>
                          <td className="px-3 py-2 font-bold">{row.wickets}</td>
                          <td className="px-3 py-2">{row.economy}</td>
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
