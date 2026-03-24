import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Facility } from '../../types';

interface FacilityCardProps {
  facility: Facility;
}

const getDefaultImage = (sportType: string): string => {
  const imageMap: Record<string, string> = {
    Cricket:    'https://images.unsplash.com/photo-1540747913346-19e32dc3e97e?w=600&h=360&fit=crop',
    Football:   'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=600&h=360&fit=crop',
    Badminton:  'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=600&h=360&fit=crop',
    Basketball: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=600&h=360&fit=crop',
    Tennis:     'https://images.unsplash.com/photo-1622279457486-62dcc4a431d6?w=600&h=360&fit=crop',
    Swimming:   'https://images.unsplash.com/photo-1576610616656-d3aa5d1f4534?w=600&h=360&fit=crop',
  };
  return imageMap[sportType] || 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=600&h=360&fit=crop';
};

const FacilityCard: React.FC<FacilityCardProps> = ({ facility }) => {
  const navigate = useNavigate();

  const handleCardClick = () => navigate(`/sports-manage/booking/${facility.id}`);
  const handleViewBooking = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigate(`/sports-manage/booking/${facility.id}`);
  };

  const imageUrl = facility.imageUrl || getDefaultImage(facility.sportType);

  return (
    <div
      onClick={handleCardClick}
      className="group relative bg-white rounded-2xl border border-gray-200 overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:border-blue-300"
    >
      {/* ── Image ── */}
      <div className="relative h-44 overflow-hidden bg-gray-100">
        <img
          src={imageUrl}
          alt={facility.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />

        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />

        {/* Sport type badge */}
        <span className="absolute top-3 left-3 px-3 py-1 bg-white/90 backdrop-blur-sm text-blue-700 text-xs font-semibold rounded-full border border-blue-100">
          {facility.sportType}
        </span>
      </div>

      {/* ── Content ── */}
      <div className="p-5">
        {/* Availability */}
        <div className="flex items-center gap-2 mb-3">
          <span className="w-2 h-2 rounded-full bg-green-500 flex-shrink-0" />
          <span className="text-xs font-medium text-green-600">Available</span>
        </div>

        {/* Name */}
        <h3 className="text-base font-semibold text-gray-900 mb-1 leading-snug group-hover:text-blue-700 transition-colors duration-200">
          {facility.name}
        </h3>

        {/* Description */}
        <p className="text-sm text-gray-500 line-clamp-2 mb-5 leading-relaxed">
          {facility.description || 'Reserve your slot and enjoy world-class sports facilities on campus.'}
        </p>

        {/* CTA Button */}
        <button
          onClick={handleViewBooking}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white text-sm font-semibold rounded-xl transition-all duration-200"
        >
          <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          Book a Slot
          <svg
            className="w-4 h-4 flex-shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
            fill="none" stroke="currentColor" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default FacilityCard;