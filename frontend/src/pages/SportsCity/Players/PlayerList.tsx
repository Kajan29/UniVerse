import React from "react";
import { Player } from "../../../types";
import api from "../../../services/api";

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
    <div className="sports-section">
      <h2 className="sports-section-title">Players</h2>
      <div className="sports-table-wrap">
      <table className="sports-table sports-table-head-blue sports-table-zebra-neutral">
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
                {!p.isApproved && (
                  <button
                    className="sports-action-btn sports-action-btn-emerald"
                    onClick={() => approvePlayer(p.id)}
                  >
                    Approve
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
};

export default PlayerList;
