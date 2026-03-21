import React, { useEffect, useState } from "react";
import api from "../../../services/api";
import { Player, Team } from "../../../types";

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
    <div className="mt-5">
      <h2 className="sports-history-title">Past Year History ({new Date().getFullYear() - 1})</h2>

      <h3 className="sports-subsection-title">Teams</h3>
      <div className="sports-section sports-table-wrap">
      <table className="sports-table sports-table-head-indigo sports-table-zebra-indigo">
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
      </div>

      <h3 className="sports-subsection-title">Players</h3>
      <div className="sports-table-wrap">
      <table className="sports-table sports-table-head-indigo sports-table-zebra-indigo">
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
    </div>
  );
};

export default PastYearHistory;
