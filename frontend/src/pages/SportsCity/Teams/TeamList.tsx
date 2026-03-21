import React from "react";
import { Team } from "../../../types";
import api from "../../../services/api";

interface Props {
  teams: Team[];
  refresh: () => void;
}

const TeamList: React.FC<Props> = ({ teams, refresh }) => {
  const approveTeam = async (id: number) => {
    await api.post(`/teams/${id}/approve`);
    refresh();
  };

  return (
    <div className="sports-section">
      <h2 className="sports-section-title">Teams</h2>
      <div className="sports-table-wrap">
      <table className="sports-table sports-table-head-violet sports-table-zebra-violet">
        <thead>
          <tr>
            <th>Name</th>
            <th>Sport ID</th>
            <th>Approved</th>
            <th>Total Points</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {teams.map((t) => (
            <tr key={t.id}>
              <td>{t.name}</td>
              <td>{t.sportId}</td>
              <td>{t.isApproved ? "Yes" : "No"}</td>
              <td>{t.totalPoints}</td>
              <td>
                {!t.isApproved && (
                  <button
                    className="sports-action-btn sports-action-btn-blue"
                    onClick={() => approveTeam(t.id)}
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

export default TeamList;
