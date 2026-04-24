import { useEffect, useMemo, useState } from 'react';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import HeroSection from '@/components/landing/HeroSection';
import MatchCard from '@/pages/SportsLive/components/MatchCard';
import SearchPanel from '@/pages/SportsLive/components/SearchPanel';
import { cricketLiveService } from '@/services/cricketLiveService';
import type { CricketMatch, CricketSearchResponse } from '@/types/cricketLive';

const FAVORITES_KEY = 'cricket-live-favorites';

const readFavorites = (): string[] => {
  try {
    const value = localStorage.getItem(FAVORITES_KEY);
    if (!value) {
      return [];
    }

    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item) => typeof item === 'string') : [];
  } catch {
    return [];
  }
};

export default function CricketLiveDashboardPage() {
  const [liveMatches, setLiveMatches] = useState<CricketMatch[]>([]);
  const [upcomingMatches, setUpcomingMatches] = useState<CricketMatch[]>([]);
  const [favorites, setFavorites] = useState<string[]>(readFavorites);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<CricketSearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);

  const refreshData = async (isInitial = false) => {
    try {
      if (isInitial) {
        setLoading(true);
      }

      setError(null);
      const [live, upcoming] = await Promise.all([
        cricketLiveService.getLiveMatches(),
        cricketLiveService.getUpcomingMatches(),
      ]);

      setLiveMatches(live);
      setUpcomingMatches(upcoming);
    } catch {
      setError('Unable to load cricket scores right now. Please try again.');
    } finally {
      if (isInitial) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    refreshData(true);

    const interval = window.setInterval(() => {
      refreshData(false);
    }, 30000);

    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSearchResults(null);
      setSearchError(null);
      return;
    }

    const handle = window.setTimeout(async () => {
      try {
        setSearching(true);
        setSearchError(null);
        const result = await cricketLiveService.search(trimmed);
        setSearchResults(result);
      } catch {
        setSearchError('Search failed. Please retry.');
      } finally {
        setSearching(false);
      }
    }, 350);

    return () => window.clearTimeout(handle);
  }, [query]);

  const toggleFavorite = (matchId: string) => {
    setFavorites((prev) =>
      prev.includes(matchId)
        ? prev.filter((id) => id !== matchId)
        : [...prev, matchId]
    );
  };

  const favoriteMatches = useMemo(() => {
    const all = [...liveMatches, ...upcomingMatches];
    return all.filter((match) => favoriteSet.has(match.matchId));
  }, [favoriteSet, liveMatches, upcomingMatches]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <HeroSection
        backgroundImage="/images/sports-hero.jpg"
        title={<>Cricket <span className="text-primary">Live Score Center</span></>}
        subtitle="Live matches, upcoming fixtures, search, and favorite tracking in one dashboard"
        breadcrumb={{ label: 'Sports', current: 'Cricket Live' }}
        minHeight="min-h-[52vh]"
      />

      <main className="container mx-auto space-y-8 px-4 py-10">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Sports Dashboard: Cricket Live</h1>
              <p className="text-sm text-slate-500">Auto-refreshes every 30 seconds for active matches.</p>
            </div>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search team or player"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-700 md:w-80"
            />
          </div>

          {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
        </section>

        <SearchPanel loading={searching} query={query} data={searchResults} error={searchError} />

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Live Matches</h2>
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">Real-time update</p>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500">Loading live scores...</p>
          ) : liveMatches.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
              No live matches at the moment.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {liveMatches.map((match) => (
                <MatchCard
                  key={match.matchId}
                  match={match}
                  isFavorite={favoriteSet.has(match.matchId)}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          )}
        </section>

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Upcoming Matches</h2>
            <p className="text-xs text-slate-500">Plan your watchlist ahead</p>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500">Loading upcoming fixtures...</p>
          ) : upcomingMatches.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
              No upcoming fixtures available.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {upcomingMatches.map((match) => (
                <MatchCard
                  key={match.matchId}
                  match={match}
                  isFavorite={favoriteSet.has(match.matchId)}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          )}
        </section>

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">Favorite Matches</h2>
            <p className="text-xs text-slate-500">Stored on this browser</p>
          </div>

          {favoriteMatches.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
              Mark matches as favorite to track them quickly.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {favoriteMatches.map((match) => (
                <MatchCard
                  key={match.matchId}
                  match={match}
                  isFavorite={favoriteSet.has(match.matchId)}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
