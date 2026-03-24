import React, { useState, useEffect } from 'react';
import SearchBar from '../../../components/SportsCity/SearchBar';
import FacilityCard from '../../../components/SportsCity/FacilityCard';
import { Facility } from '../../../types';
import api from '../../../services/api';
import { SportsCityLayout } from '../../../components/SportsCity/SportsCityLayout';

const SPORT_FILTERS = ['All', 'Cricket', 'Football', 'Badminton', 'Basketball', 'Tennis', 'Swimming'];

const SPORT_ICONS: Record<string, React.ReactNode> = {
  All: (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
    </svg>
  ),
  Cricket: (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1M4.22 4.22l.707.707m12.728 12.728l.707.707M1 12h1m20 0h1M4.22 19.78l.707-.707M18.95 5.05l.707-.707" />
    </svg>
  ),
  Football: (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3l2 5h5l-4 3 1 5-4-3-4 3 1-5-4-3h5z" />
    </svg>
  ),
  Badminton: (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 20V4M4 12h16" />
    </svg>
  ),
  Basketball: (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12h18M12 3c2 3 2 6 0 9s-2 6 0 9" />
    </svg>
  ),
  Tennis: (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" strokeWidth={2} />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9c3 1 6 0 9-3M12 21c0-3 3-6 9-6" />
    </svg>
  ),
  Swimming: (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 16c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4.5 0 3 2 4.5 0M3 12c1.5-2 3-2 4.5 0s3 2 4.5 0 3-2 4.5 0 3 2 4.5 0" />
    </svg>
  ),
};

/* ── Skeleton card ── */
const SkeletonCard: React.FC = () => (
  <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden animate-pulse">
    <div className="h-44 bg-gray-200" />
    <div className="p-5 space-y-3">
      <div className="h-3 w-16 bg-gray-100 rounded-full" />
      <div className="h-4 w-3/4 bg-gray-200 rounded" />
      <div className="h-3 w-full bg-gray-100 rounded" />
      <div className="h-3 w-5/6 bg-gray-100 rounded" />
      <div className="h-9 w-full bg-gray-100 rounded-xl mt-2" />
    </div>
  </div>
);

const FacilitiesPage: React.FC = () => {
  const [searchQuery, setSearchQuery]   = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [facilities, setFacilities]     = useState<Facility[]>([]);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState<string | null>(null);

  useEffect(() => { fetchFacilities(); }, []);

  const fetchFacilities = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get<Facility[]>('/facilities');
      setFacilities(response.data);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load facilities');
    } finally {
      setLoading(false);
    }
  };

  const filteredFacilities = facilities.filter(f => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      f.name.toLowerCase().includes(q) ||
      (f.description?.toLowerCase().includes(q)) ||
      f.sportType.toLowerCase().includes(q);
    const matchesFilter = activeFilter === 'All' || f.sportType === activeFilter;
    return matchesSearch && matchesFilter;
  });

  /* ── Stats ── */
  const totalAvailable = facilities.length;
  const sportsCount    = new Set(facilities.map(f => f.sportType)).size;

  /* ─────────────────── RENDER ─────────────────── */
  return (
    <SportsCityLayout>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-7">

          {/* ══════════════════════════════════════════
              HERO HEADER
          ══════════════════════════════════════════ */}
          <div className="relative bg-white rounded-2xl border border-gray-200 overflow-hidden">
            {/* Subtle top accent line */}
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-indigo-500 to-blue-400" />

            <div className="px-6 sm:px-8 pt-8 pb-6">
              {/* Top row */}
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-xs font-semibold mb-3">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    University Sports Network
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                    Sports Facilities
                  </h1>
                  <p className="mt-1.5 text-sm text-gray-500 max-w-md">
                    Discover and book world-class sports venues available exclusively for university students.
                  </p>
                </div>

                {/* Quick stats */}
                <div className="flex gap-3 flex-shrink-0">
                  <div className="text-center px-5 py-3 bg-blue-50 rounded-xl border border-blue-100">
                    <p className="text-xl font-bold text-blue-700">{loading ? '—' : totalAvailable}</p>
                    <p className="text-xs text-blue-500 font-medium mt-0.5">Venues</p>
                  </div>
                  <div className="text-center px-5 py-3 bg-green-50 rounded-xl border border-green-100">
                    <p className="text-xl font-bold text-green-700">{loading ? '—' : sportsCount}</p>
                    <p className="text-xs text-green-500 font-medium mt-0.5">Sports</p>
                  </div>
                </div>
              </div>

              {/* Search bar inside header */}
              <SearchBar
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                placeholder="Search by name, sport, or description…"
              />
            </div>
          </div>

          {/* ══════════════════════════════════════════
              FILTER PILLS + RESULTS COUNT
          ══════════════════════════════════════════ */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            {/* Pills */}
            <div className="flex flex-wrap gap-2">
              {SPORT_FILTERS.map(sport => {
                const isActive = activeFilter === sport;
                return (
                  <button
                    key={sport}
                    onClick={() => setActiveFilter(sport)}
                    className={[
                      'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all duration-150',
                      isActive
                        ? 'bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-200'
                        : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300 hover:text-blue-700 hover:bg-blue-50',
                    ].join(' ')}
                  >
                    {SPORT_ICONS[sport]}
                    {sport}
                  </button>
                );
              })}
            </div>

            {/* Results count + clear */}
            {!loading && (
              <div className="flex items-center gap-3 flex-shrink-0">
                <p className="text-xs text-gray-400 font-medium whitespace-nowrap">
                  {filteredFacilities.length} of {totalAvailable} shown
                </p>
                {(searchQuery || activeFilter !== 'All') && (
                  <button
                    onClick={() => { setSearchQuery(''); setActiveFilter('All'); }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800 transition-colors"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    Clear
                  </button>
                )}
              </div>
            )}
          </div>

          {/* ══════════════════════════════════════════
              LOADING STATE — skeleton grid
          ══════════════════════════════════════════ */}
          {loading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {Array.from({ length: 8 }).map((_, i) => (
                <SkeletonCard key={i} />
              ))}
            </div>
          )}

          {/* ══════════════════════════════════════════
              ERROR STATE
          ══════════════════════════════════════════ */}
          {!loading && error && (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-red-100">
              <div className="w-14 h-14 mb-4 flex items-center justify-center bg-red-50 rounded-2xl border border-red-100">
                <svg className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h3 className="text-base font-semibold text-gray-900 mb-1">Failed to load facilities</h3>
              <p className="text-sm text-gray-400 mb-6 text-center max-w-xs">{error}</p>
              <button
                onClick={fetchFacilities}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-sm font-semibold rounded-xl transition-all duration-200"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Try Again
              </button>
            </div>
          )}

          {/* ══════════════════════════════════════════
              FACILITIES GRID
          ══════════════════════════════════════════ */}
          {!loading && !error && filteredFacilities.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredFacilities.map(facility => (
                <FacilityCard key={facility.id} facility={facility} />
              ))}
            </div>
          )}

          {/* ══════════════════════════════════════════
              EMPTY STATE
          ══════════════════════════════════════════ */}
          {!loading && !error && filteredFacilities.length === 0 && (
            <div className="flex flex-col items-center justify-center py-24 bg-white rounded-2xl border border-dashed border-gray-200">
              <div className="w-14 h-14 mb-4 flex items-center justify-center bg-gray-50 rounded-2xl border border-gray-200">
                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h3 className="text-sm font-semibold text-gray-900 mb-1">No facilities found</h3>
              <p className="text-xs text-gray-400 mb-5">
                No results for "{searchQuery || activeFilter}" — try adjusting your search or filter.
              </p>
              <button
                onClick={() => { setSearchQuery(''); setActiveFilter('All'); }}
                className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-xl transition-colors duration-150"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Clear all filters
              </button>
            </div>
          )}

        </div>
      </div>
    </SportsCityLayout>
  );
};

export default FacilitiesPage;