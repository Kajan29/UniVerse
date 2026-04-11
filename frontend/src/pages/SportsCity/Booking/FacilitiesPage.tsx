import React, { useState, useEffect } from 'react';
import SearchBar from '../../../components/SportsCity/SearchBar';
import FacilityCard from '../../../components/SportsCity/FacilityCard';
import { Facility } from '../../../types';
import api from '../../../services/api';
import { Skeleton } from '../../../components/ui/skeleton';
import Navbar from '../../../components/landing/Navbar';

const SPORT_FILTERS = ['All', 'Cricket', 'Football', 'Badminton', 'Basketball', 'Tennis', 'Swimming'];

const FacilitiesPageShell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="min-h-screen bg-gray-50">
    <Navbar />
    <div className="pt-20">{children}</div>
  </div>
);

const FacilitiesPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('All');
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchFacilities();
  }, []);

  const fetchFacilities = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await api.get<Facility[]>('/facilities');
      setFacilities(response.data);
    } catch (err: any) {
      console.error('Error fetching facilities:', err);
      setError(err.response?.data?.message || 'Failed to load facilities');
    } finally {
      setLoading(false);
    }
  };

  const filteredFacilities = facilities.filter(facility => {
    const matchesSearch =
      facility.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (facility.description?.toLowerCase().includes(searchQuery.toLowerCase())) ||
      facility.sportType.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = activeFilter === 'All' || facility.sportType === activeFilter;
    return matchesSearch && matchesFilter;
  });

  /* ── Loading ── */
  if (loading) {
    return (
      <FacilitiesPageShell>
        <div>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-2">
                <Skeleton className="h-7 w-44" />
                <Skeleton className="h-4 w-56" />
              </div>
              <div className="flex gap-2">
                <Skeleton className="h-7 w-24 rounded-full" />
                <Skeleton className="h-7 w-20 rounded-full" />
              </div>
            </div>
            {/* Search + filter chips */}
            <div className="space-y-3">
              <Skeleton className="h-10 w-full rounded-xl" />
              <div className="flex gap-2 flex-wrap">
                {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <Skeleton key={i} className="h-7 w-20 rounded-full" />
                ))}
              </div>
            </div>
            {/* Facility card grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                <div key={i} className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                  <Skeleton className="h-40 w-full rounded-none" />
                  <div className="p-4 space-y-2">
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-9 w-full rounded-xl mt-2" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </FacilitiesPageShell>
    );
  }

  /* ── Error ── */
  if (error) {
    return (
      <FacilitiesPageShell>
        <div className="flex items-center justify-center bg-gray-50 p-6 min-h-[calc(100vh-5rem)]">
          <div className="bg-white rounded-2xl border border-gray-200 p-8 max-w-sm w-full text-center shadow-sm">
            <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-red-50 border border-red-100 flex items-center justify-center">
              <svg className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-base font-semibold text-gray-900 mb-1">Failed to load facilities</h3>
            <p className="text-sm text-gray-500 mb-5">{error}</p>
            <button
              onClick={fetchFacilities}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-sm font-semibold rounded-xl transition-all duration-200"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Try again
            </button>
          </div>
        </div>
      </FacilitiesPageShell>
    );
  }

  /* ── Main Page ── */
  return (
    <FacilitiesPageShell>
      <div className="bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">

          {/* ── Page header ── */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="w-2 h-2 rounded-full bg-green-500" />
                <span className="text-xs font-medium text-green-600">
                  {facilities.length} facilities available
                </span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 leading-tight">
                Sports Facilities
              </h1>
              <p className="text-sm text-gray-500 mt-0.5">
                Browse and book campus sports venues
              </p>
            </div>

            {/* Quick stats pill row */}
            <div className="flex items-center gap-2 flex-wrap">
              {[
                { label: 'Open now', value: String(facilities.length), color: 'bg-green-50 text-green-700 border-green-200' },
                { label: 'Sports', value: String(SPORT_FILTERS.length - 1), color: 'bg-blue-50 text-blue-700 border-blue-200' },
              ].map(stat => (
                <div
                  key={stat.label}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium ${stat.color}`}
                >
                  <span className="font-bold">{stat.value}</span>
                  <span>{stat.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Search + Filter row ── */}
          <div className="space-y-3">
            <SearchBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              placeholder="Search by name, sport, or description…"
            />

            {/* Sport filter chips */}
            <div className="flex items-center gap-2 flex-wrap">
              {SPORT_FILTERS.map(sport => (
                <button
                  key={sport}
                  onClick={() => setActiveFilter(sport)}
                  className={[
                    'px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all duration-150',
                    activeFilter === sport
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-white text-gray-600 border-gray-200 hover:border-blue-300 hover:text-blue-600',
                  ].join(' ')}
                >
                  {sport}
                </button>
              ))}

              {/* Results count — right side */}
              {(searchQuery || activeFilter !== 'All') && (
                <span className="ml-auto text-xs text-gray-400">
                  {filteredFacilities.length} result{filteredFacilities.length !== 1 ? 's' : ''}
                </span>
              )}
            </div>
          </div>

          {/* ── Grid or Empty state ── */}
          {filteredFacilities.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredFacilities.map(facility => (
                <FacilityCard key={facility.id} facility={facility} />
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-200 py-20 text-center">
              <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center">
                <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <h3 className="text-sm font-semibold text-gray-800 mb-1">No facilities found</h3>
              <p className="text-xs text-gray-400 mb-5">
                Try a different sport filter or search term
              </p>
              <button
                onClick={() => { setSearchQuery(''); setActiveFilter('All'); }}
                className="px-4 py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors duration-150"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      </div>
    </FacilitiesPageShell>
  );
};

export default FacilitiesPage;