import { useEffect, useMemo, useState } from 'react';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import HeroSection from '@/components/landing/HeroSection';
import MatchCard from '@/pages/SportsLive/components/MatchCard';
import SearchPanel from '@/pages/SportsLive/components/SearchPanel';
import SourceFilterPanel from '@/pages/SportsLive/components/SourceFilterPanel';
import { cricketLiveService } from '@/services/cricketLiveService';
import type { CricketDashboardResponse, CricketMatch, CricketSearchResponse } from '@/types/cricketLive';

const FAVORITES_KEY = 'cricket-live-favorites';

const SAMPLE_FAVORITE_MATCHES: CricketMatch[] = [
  {
    matchId: 'sample-live-1',
    name: 'Cricket Titans vs Cricket Warriors',
    matchType: 'T20',
    venue: 'UniVerse Cricket Ground',
    dateTimeGmt: new Date().toISOString(),
    status: 'Cricket Titans need 24 runs in 18 balls',
    seriesName: 'UniVerse Inter Faculty T20',
    matchStarted: true,
    matchEnded: false,
    currentBattingTeam: 'Cricket Titans',
    currentBowlingTeam: 'Cricket Warriors',
    inningsPhase: 'Second innings',
    teams: [
      {
        name: 'Cricket Titans',
        shortName: 'CT',
        scoreText: '142/5 (17.0)',
        inning: '2nd innings',
      },
      {
        name: 'Cricket Warriors',
        shortName: 'CW',
        scoreText: '165/7 (20.0)',
        inning: '1st innings',
      },
    ],
    sources: [
      {
        type: 'series',
        id: 'universe-inter-faculty-t20',
        name: 'UniVerse Inter Faculty T20',
      },
    ],
  },
  {
    matchId: 'sample-live-2',
    name: 'Cricket Titans vs Royal Campus CC',
    matchType: 'T20',
    venue: 'UniVerse Sports Complex',
    dateTimeGmt: new Date().toISOString(),
    status: 'Innings break',
    seriesName: 'UniVerse Invitational Cup',
    matchStarted: true,
    matchEnded: false,
    currentBattingTeam: 'Royal Campus CC',
    currentBowlingTeam: 'Cricket Titans',
    inningsPhase: 'Innings break',
    teams: [
      {
        name: 'Cricket Titans',
        shortName: 'CT',
        scoreText: '178/6 (20.0)',
        inning: '1st innings',
      },
      {
        name: 'Royal Campus CC',
        shortName: 'RCC',
        scoreText: 'Yet to bat',
        inning: '2nd innings',
      },
    ],
    sources: [
      {
        type: 'series',
        id: 'universe-invitational-cup',
        name: 'UniVerse Invitational Cup',
      },
    ],
  },
];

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

const parseSelectedSource = (value: string) => {
  if (!value) {
    return { sourceType: undefined, sourceId: undefined };
  }

  const [sourceType, ...sourceIdParts] = value.split(':');
  const sourceId = sourceIdParts.join(':');

  return {
    sourceType: sourceType || undefined,
    sourceId: sourceId || undefined,
  };
};

export default function CricketLiveDashboardPage() {
  const [dashboard, setDashboard] = useState<CricketDashboardResponse>({
    availableSources: [],
    liveMatches: [],
    upcomingMatches: [],
  });
  const [favorites, setFavorites] = useState<string[]>(readFavorites);
  const [query, setQuery] = useState('');
  const [selectedSource, setSelectedSource] = useState('');
  const [searchResults, setSearchResults] = useState<CricketSearchResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);
  const { liveMatches, upcomingMatches, availableSources } = dashboard;

  const refreshData = async (isInitial = false) => {
    try {
      if (isInitial) {
        setLoading(true);
      }

      setError(null);
      const response = await cricketLiveService.getDashboard(parseSelectedSource(selectedSource));
      setDashboard(response);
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
  }, [selectedSource]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      refreshData(false);
    }, 30000);

    return () => window.clearInterval(interval);
  }, [selectedSource]);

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

  const sampleFavoriteMatches = useMemo(() => {
    const all = [...liveMatches, ...upcomingMatches];
    return all.length > 0 ? all.slice(0, 2) : SAMPLE_FAVORITE_MATCHES;
  }, [liveMatches, upcomingMatches]);

  const displayedFavoriteMatches = favoriteMatches.length > 0 ? favoriteMatches : sampleFavoriteMatches;
  const showingSampleFavorites = favoriteMatches.length === 0;

  const selectedSourceLabel = useMemo(() => {
    if (!selectedSource) {
      return 'All sources';
    }

    const current = availableSources.find((source) => `${source.type}:${source.id}` === selectedSource);
    return current?.name ?? 'Selected source';
  }, [availableSources, selectedSource]);

  const matchesSummary = useMemo(() => {
    return `${liveMatches.length} live and ${upcomingMatches.length} upcoming matches`;
  }, [liveMatches.length, upcomingMatches.length]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <HeroSection
        backgroundImage="/images/sports-hero.jpg"
        title={<>Cricket <span className="text-primary">Live Score Center</span></>}
        subtitle="Only UniVerse cricket matches and fixtures where UniVerse is participating"
        breadcrumb={{ label: 'Sports', current: 'Cricket Live' }}
        minHeight="min-h-[52vh]"
      />

      <main className="container mx-auto space-y-8 px-4 py-10">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Sports Dashboard: Cricket Live</h1>
              <p className="text-sm text-slate-500">Shows only UniVerse cricket scores and matches involving UniVerse.</p>
            </div>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search team or player"
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm text-slate-900 outline-none transition focus:border-slate-700 md:w-80"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-600">
            <span className="rounded-full bg-slate-100 px-3 py-1 font-medium">{selectedSourceLabel}</span>
            <span>{matchesSummary}</span>
          </div>

          {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
        </section>

        <SourceFilterPanel
          options={availableSources}
          selectedValue={selectedSource}
          onChange={setSelectedSource}
          loading={loading}
        />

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
              No live matches found for the selected source.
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
              No upcoming fixtures found for the selected source.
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
            <p className="text-xs text-slate-500">
              {showingSampleFavorites ? 'Sample favorites' : 'Stored on this browser'}
            </p>
          </div>

          {showingSampleFavorites ? (
            <p className="mb-4 rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
              Sample favorite matches are shown below. Click Favorite on any match to save your own list in this browser.
            </p>
          ) : null}

          {displayedFavoriteMatches.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {displayedFavoriteMatches.map((match) => (
                <MatchCard
                  key={match.matchId}
                  match={match}
                  isFavorite={favoriteSet.has(match.matchId)}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed border-slate-300 bg-white p-4 text-sm text-slate-500">
              Mark matches as favorite to track them quickly.
            </p>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
}
