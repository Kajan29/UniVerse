import React, { useState } from 'react';
import { ConnectedPlayer } from '../../types';
import { sportsCityBookingService } from '../../services/sportsCityBookingService';

interface PlayerSearchProps {
  facilityId?: number;
  selectedPlayers: ConnectedPlayer[];
  onAddPlayer: (player: ConnectedPlayer) => void;
  onRemovePlayer: (studentId: number) => void;
}

const PlayerSearch: React.FC<PlayerSearchProps> = ({
  facilityId,
  selectedPlayers,
  onAddPlayer,
  onRemovePlayer
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<ConnectedPlayer[]>([]);
  const [searching, setSearching] = useState(false);

  // Real API search function
  const searchPlayers = async (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    setSearching(true);
    
    try {
      const players = await sportsCityBookingService.searchPlayers(query, facilityId);
      const mappedPlayers: ConnectedPlayer[] = players.map(p => ({
        studentId: p.playerId,
        studentName: p.name,
        availablePoints: p.availablePoints
      }));
      setSearchResults(mappedPlayers);
    } catch (error) {
      console.error('Error searching players:', error);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    searchPlayers(value);
  };

  const handleAddPlayer = (player: ConnectedPlayer) => {
    if (!selectedPlayers.find(p => p.studentId === player.studentId)) {
      onAddPlayer(player);
      setSearchQuery('');
      setSearchResults([]);
    }
  };

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-800 flex items-center">
        <svg className="w-6 h-6 mr-2 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
        Connect Players (Optional)
      </h3>
      
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => handleSearchChange(e.target.value)}
          placeholder="Search by Student ID or Name..."
          className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all duration-200 text-gray-700"
        />
      </div>

      {searching && (
        <div className="flex items-center justify-center py-4 text-gray-600">
          <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-indigo-600 mr-3"></div>
          <span className="text-sm font-medium">Searching players...</span>
        </div>
      )}

      {searchResults.length > 0 && (
        <div className="bg-gray-50 rounded-xl border-2 border-gray-200 max-h-48 overflow-y-auto">
          {searchResults.map((player) => (
            <div 
              key={player.studentId} 
              onClick={() => handleAddPlayer(player)}
              className="flex items-center justify-between p-3 hover:bg-indigo-50 cursor-pointer transition-colors duration-150 border-b border-gray-200 last:border-b-0"
            >
              <div className="flex-1">
                <p className="font-semibold text-gray-800">{player.studentName}</p>
                <p className="text-xs text-gray-500">ID: {player.studentId}</p>
              </div>
              <div className="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-xs font-bold">
                {player.availablePoints} pts
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedPlayers.length > 0 && (
        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 rounded-xl p-4 border-2 border-indigo-200">
          <h4 className="text-sm font-bold text-gray-800 mb-3">
            Selected Players ({selectedPlayers.length})
          </h4>
          <div className="space-y-2">
            {selectedPlayers.map((player) => (
              <div key={player.studentId} className="flex items-center justify-between bg-white rounded-lg p-3 shadow-sm">
                <div className="flex-1">
                  <p className="font-semibold text-gray-800 text-sm">{player.studentName}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-gray-500">ID: {player.studentId}</span>
                    <span className="text-xs px-2 py-0.5 bg-green-100 text-green-700 rounded-full font-medium">
                      {player.availablePoints} pts available
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemovePlayer(player.studentId)}
                  className="ml-3 p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors duration-150"
                  aria-label="Remove player"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default PlayerSearch;
