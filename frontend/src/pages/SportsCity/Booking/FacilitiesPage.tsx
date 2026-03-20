import React, { useState, useEffect } from 'react';
import SearchBar from '../../../components/SportsCity/SearchBar';
import FacilityCard from '../../../components/SportsCity/FacilityCard';
import { Facility } from '../../../types';
import api from '../../../services/api';
import { SportsCityLayout } from '../../../components/SportsCity/SportsCityLayout';

const FacilitiesPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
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

  // Filter facilities based on search query
  const filteredFacilities = facilities.filter(facility =>
    facility.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (facility.description && facility.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
    facility.sportType.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <SportsCityLayout>
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="text-center">
            <div className="inline-block animate-spin rounded-full h-20 w-20 border-t-4 border-b-4 border-orange-500 mb-5"></div>
            <p className="text-2xl font-black text-gray-900 uppercase tracking-wide">Loading Facilities...</p>
            <p className="text-sm text-gray-500 font-semibold mt-2">Finding available sports venues</p>
          </div>
        </div>
      </SportsCityLayout>
    );
  }

  if (error) {
    return (
      <SportsCityLayout>
        <div className="min-h-screen flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full text-center border-2 border-red-200">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-red-100 rounded-2xl mx-auto mb-6">
              <svg className="w-12 h-12 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-3xl font-black text-gray-900 mb-3 uppercase tracking-wide">Error Loading Facilities</h3>
            <p className="text-gray-600 font-semibold mb-6">{error}</p>
            <button 
              onClick={fetchFacilities}
              className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white font-black uppercase tracking-wide rounded-xl transition-all duration-300 shadow-lg hover:shadow-2xl hover:scale-105 active:scale-95"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Try Again
            </button>
          </div>
        </div>
      </SportsCityLayout>
    );
  }

  return (
    <SportsCityLayout>
      <div className="min-h-screen py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Header */}
          <div className="text-center mb-10">
            <h1 className="text-4xl sm:text-5xl font-black text-gray-900 mb-4 uppercase tracking-wide">
              Sports Facilities
            </h1>
            <p className="text-lg text-gray-600 font-semibold max-w-2xl mx-auto">
              Browse and book available sports facilities for your activities
            </p>
          </div>

        {/* Search Bar */}
        <div className="mb-8">
          <SearchBar 
            searchQuery={searchQuery} 
            onSearchChange={setSearchQuery}
            placeholder="Search facilities by name, sport, or description..."
          />
        </div>

        {/* Facilities Grid */}
        {filteredFacilities.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredFacilities.map(facility => (
              <FacilityCard key={facility.id} facility={facility} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="inline-flex items-center justify-center w-24 h-24 bg-gradient-to-br from-orange-50 to-red-50 rounded-2xl border-2 border-orange-200 mx-auto mb-6">
              <svg className="w-12 h-12 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h3 className="text-2xl font-black text-gray-900 mb-2 uppercase tracking-wide">No Facilities Found</h3>
            <p className="text-gray-600 font-semibold">Try adjusting your search criteria</p>
          </div>
        )}
        </div>
      </div>
    </SportsCityLayout>
  );
};

export default FacilitiesPage;
