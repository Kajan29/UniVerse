import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Team, Player } from "../../../types";
import api from "../../../services/api";
import TeamList from "../Teams/TeamList";
import PlayerList from "../Players/PlayerList";
import PastYearHistory from "../History/PastYearHistory";
import { SportsCityLayout } from "../../../components/SportsCity/SportsCityLayout";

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
      <div className="sports-dashboard-shell">
        <div className="sports-dashboard-header">
          <h1 className="sports-dashboard-title">Admin / Council Dashboard</h1>
          <div className="flex gap-2">
          <button 
            className="sports-facilities-btn"
            onClick={() => navigate('/sports-manage/facilities')}
          >
            <svg 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
              className="mr-2 h-5 w-5"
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
          <button
            className="sports-facilities-btn"
            onClick={() => navigate('/sports-booking/new')}
          >
            New Booking
          </button>
          </div>
        </div>
        <TeamList teams={teams} refresh={fetchAll} />
        <PlayerList players={players} refresh={fetchAll} />
        <PastYearHistory />
      </div>
    </SportsCityLayout>
  );
};

export default AdminDashboard;
