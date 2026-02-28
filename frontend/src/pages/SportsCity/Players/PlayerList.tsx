import React from "react";
import { Player } from "../../../types";
import api from "../../../services/api";
import "../../../styles/SportsCity/PlayerList.css";

interface Props {
  players: Player[];
  refresh: () => void;
}

const PlayerList: React.FC<Props> = ({ players, refresh }) => {
  const approvePlayer = async (id: number) => {
    await api.post(`/players/${id}/approve`);
    refresh();
  };

  return (
    <div>
      <h2>Players</h2>
      <table className="player-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>Role</th>
            <th>Team ID</th>
            <th>Points</th>
            <th>Approved</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {players.map((p) => (
            <tr key={p.id}>
              <td>{p.fullName}</td>
              <td>{p.role}</td>
              <td>{p.teamId}</td>
              <td>{p.points}</td>
              <td>{p.isApproved ? "Yes" : "No"}</td>
              <td>
                {!p.isApproved && <button onClick={() => approvePlayer(p.id)}>Approve</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PlayerList;
