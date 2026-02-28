import React, { useEffect, useState } from "react";
import { Team, Player } from "../../../types";
import api from "../../../services/api";
import TeamList from "../Teams/TeamList";
import PlayerList from "../Players/PlayerList";
import BookingForm from "../Booking/BookingForm";
import PastYearHistory from "../History/PastYearHistory";
import "../../../styles/SportsCity/AdminDashboard.css";

const AdminDashboard: React.FC = () => {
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
    <div className="dashboard-container">
      <h1>Admin / Council Dashboard</h1>
      <BookingForm onBookingSuccess={fetchAll} />
      <TeamList teams={teams} refresh={fetchAll} />
      <PlayerList players={players} refresh={fetchAll} />
      <PastYearHistory />
    </div>
  );
};

export default AdminDashboard;
