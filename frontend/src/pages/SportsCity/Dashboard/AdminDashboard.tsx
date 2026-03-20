import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Team, Player } from "../../../types";
import api from "../../../services/api";
import TeamList from "../Teams/TeamList";
import PlayerList from "../Players/PlayerList";
import BookingForm from "../Booking/BookingForm";
import PastYearHistory from "../History/PastYearHistory";
import { SportsCityLayout } from "../../../components/SportsCity/SportsCityLayout";
import "../../../styles/SportsCity/AdminDashboard.css";

const AdminDashboard: React.FC = () => {
  const navigate = useNavigate();
  const [teams, setTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);

  const fetchAll = async () => {
    const teamRes = await api.get<Team[]>("/teams");
    const playerRes = await api.get<Player[]>("/players");
    setTeams(teamRes.data);
    setPlayers(playerRes.data);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  return (
    <SportsCityLayout>
      <div className="dashboard-container">
        <div className="dashboard-header">
          <h1>Admin / Council Dashboard</h1>
          <button 
            className="btn-facilities-booking"
            onClick={() => navigate('/sports-manage/facilities')}
          >
            <svg 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
              style={{ width: '20px', height: '20px', marginRight: '8px' }}
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" 
              />
            </svg>
            Facilities Booking
          </button>
        </div>
        <BookingForm onBookingSuccess={fetchAll} />
        <TeamList teams={teams} refresh={fetchAll} />
        <PlayerList players={players} refresh={fetchAll} />
        <PastYearHistory />
      </div>
    </SportsCityLayout>
  );
};

export default AdminDashboard;
