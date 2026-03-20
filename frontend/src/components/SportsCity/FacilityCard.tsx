import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Facility } from '../../types';

interface FacilityCardProps {
  facility: Facility;
}

const FacilityCard: React.FC<FacilityCardProps> = ({ facility }) => {
  const navigate = useNavigate();

  const handleViewBooking = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(`/sports-manage/booking/${facility.id}`);
  };

  const handleCardClick = () => {
    navigate(`/sports-manage/booking/${facility.id}`);
  };

  // Fallback images based on sport type
  const getDefaultImage = (sportType: string): string => {
    const imageMap: { [key: string]: string } = {
      'Cricket': 'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=500&h=300&fit=crop',
      'Football': 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=500&h=300&fit=crop',
      'Badminton': 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=500&h=300&fit=crop',
      'Basketball': 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=500&h=300&fit=crop',
      'Tennis': 'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?w=500&h=300&fit=crop',
      'Swimming': 'https://images.unsplash.com/photo-1576610616656-d3aa5d1f4534?w=500&h=300&fit=crop',
    };
    return imageMap[sportType] || 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=500&h=300&fit=crop';
  };

  const imageUrl = facility.imageUrl || getDefaultImage(facility.sportType);

  return (
    <div 
      className="group bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden cursor-pointer transform hover:-translate-y-2 border border-gray-200 hover:border-blue-400"
      onClick={handleCardClick}
    >
      {/* Image Section */}
      <div className="relative h-48 overflow-hidden">
        <img 
          src={imageUrl} 
          alt={facility.name}
          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>
        
        {/* Sport Type Badge */}
        <div className="absolute top-3 right-3">
          <span className="px-3 py-1 bg-blue-600 text-white text-xs font-bold rounded-full shadow-lg">
            {facility.sportType}
          </span>
        </div>
      </div>

      {/* Content Section */}
      <div className="p-5">
        <h3 className="text-xl font-bold text-gray-800 mb-2 group-hover:text-blue-600 transition-colors duration-200">
          {facility.name}
        </h3>
        <p className="text-sm text-gray-600 mb-4 line-clamp-2">
          {facility.description || 'No description available'}
        </p>
        
        {/* Action Button */}
        <button 
          className="w-full inline-flex items-center justify-center px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-semibold rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
          onClick={handleViewBooking}
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          View Booking
        </button>
      </div>
    </div>
  );
};

export default FacilityCard;
