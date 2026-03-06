import React, { useEffect, useState } from "react";
import api from "../../../services/api";
import { Player, Team } from "../../../types";
import "../../../styles/SportsCity/PastYearHistory.css";

const PastYearHistory: React.FC = () => {
  const [players, setPlayers] = useState<Player[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    const lastYear = new Date().getFullYear() - 1;
    const playerRes = await api.get<Player[]>(`/players?year=${lastYear}`);
    const teamRes = await api.get<Team[]>(`/teams?year=${lastYear}`);
    setPlayers(playerRes.data);
    setTeams(teamRes.data);
  };

  return (
    <div className="history-container">
      <h2>Past Year History ({new Date().getFullYear() - 1})</h2>

      <h3>Teams</h3>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Sport ID</th>
            <th>Total Points</th>
          </tr>
        </thead>
        <tbody>
          {teams.map((t) => (
            <tr key={t.id}>
              <td>{t.name}</td>
              <td>{t.sportId}</td>
              <td>{t.totalPoints}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3>Players</h3>
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Role</th>
            <th>Team ID</th>
            <th>Points</th>
          </tr>
        </thead>
        <tbody>
          {players.map((p) => (
            <tr key={p.id}>
              <td>{p.fullName}</td>
              <td>{p.role}</td>
              <td>{p.teamId}</td>
              <td>{p.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PastYearHistory;
