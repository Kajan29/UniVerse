import React, { useState, useEffect } from 'react';

interface SportTypeFilterProps {
  onFilterChange: (selectedSportTypes: string[]) => void;
  availableSportTypes: string[];
  disabled?: boolean;
}

const SportTypeFilter: React.FC<SportTypeFilterProps> = ({
  onFilterChange,
  availableSportTypes,
  disabled = false,
}) => {
  const [selectedSportTypes, setSelectedSportTypes] = useState<string[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);

  const handleToggleSportType = (sportType: string) => {
    if (disabled) return;

    const newSelectedTypes = selectedSportTypes.includes(sportType)
      ? selectedSportTypes.filter(t => t !== sportType)
      : [...selectedSportTypes, sportType];

    setSelectedSportTypes(newSelectedTypes);
    onFilterChange(newSelectedTypes);
  };

  const handleClearAll = () => {
    setSelectedSportTypes([]);
    onFilterChange([]);
  };

  const handleSelectAll = () => {
    setSelectedSportTypes(availableSportTypes);
    onFilterChange(availableSportTypes);
  };

  if (availableSportTypes.length === 0) {
    return null;
  }

  return (
    <div className="w-full">
      {/* Filter Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <svg className="w-5 h-5 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
          </svg>
          <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wide">Filter by Sport</h3>
        </div>
        {selectedSportTypes.length > 0 && (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-bold">
            {selectedSportTypes.length}
            <span className="text-orange-600">active</span>
          </span>
        )}
      </div>

      {/* Filter Pills - Mobile Friendly */}
      <div className="space-y-2">
        {/* Expandable Filter Section for Mobile */}
        <div className="sm:hidden">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            disabled={disabled}
            className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span className="text-sm font-semibold text-gray-700">
              {selectedSportTypes.length > 0 ? `${selectedSportTypes.length} selected` : 'Choose sports...'}
            </span>
            <svg className={`w-4 h-4 text-gray-600 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
            </svg>
          </button>

          {isExpanded && (
            <div className="mt-2 p-3 bg-white border border-gray-200 rounded-lg space-y-2 max-h-60 overflow-y-auto">
              {availableSportTypes.map(sportType => (
                <label key={sportType} className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedSportTypes.includes(sportType)}
                    onChange={() => handleToggleSportType(sportType)}
                    disabled={disabled}
                    className="w-4 h-4 text-orange-600 rounded cursor-pointer disabled:opacity-50"
                  />
                  <span className="text-sm font-medium text-gray-700">{sportType}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Desktop Filter Chips */}
        <div className="hidden sm:flex flex-wrap gap-2">
          {availableSportTypes.map(sportType => (
            <button
              key={sportType}
              onClick={() => handleToggleSportType(sportType)}
              disabled={disabled}
              className={`px-4 py-2 rounded-xl font-semibold text-sm transition-all duration-200 border-2 ${
                selectedSportTypes.includes(sportType)
                  ? 'bg-orange-500 text-white border-orange-600 shadow-lg hover:shadow-xl'
                  : 'bg-gray-100 text-gray-700 border-gray-300 hover:border-orange-400 hover:bg-orange-50'
              } disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              <span className="flex items-center gap-2">
                {selectedSportTypes.includes(sportType) && (
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
                {sportType}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      {selectedSportTypes.length > 0 && (
        <div className="flex gap-2 mt-3 pt-3 border-t border-gray-200">
          <button
            onClick={handleClearAll}
            disabled={disabled}
            className="flex-1 px-3 py-2 text-sm font-semibold text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-all disabled:opacity-50"
          >
            Clear All
          </button>
          <button
            onClick={handleSelectAll}
            disabled={disabled || selectedSportTypes.length === availableSportTypes.length}
            className="flex-1 px-3 py-2 text-sm font-semibold text-orange-700 bg-orange-100 hover:bg-orange-200 rounded-lg transition-all disabled:opacity-50"
          >
            Select All
          </button>
        </div>
      )}
    </div>
  );
};

export default SportTypeFilter;
