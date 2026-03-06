import React, { useState } from "react";
import api from "../../../services/api";

interface PlayerPointsFormProps {
  playerId: number;
  refreshPlayers: () => void;
}

const PlayerPointsForm: React.FC<PlayerPointsFormProps> = ({ playerId, refreshPlayers }) => {
  const [points, setPoints] = useState(0);

  const handleUpdate = async () => {
    await api.post(`/players/${playerId}/points`, points);
    refreshPlayers();
  };

  return (
    <div>
      <input
        type="number"
        value={points}
        onChange={(e) => setPoints(Number(e.target.value))}
        placeholder="Points"
      />
      <button onClick={handleUpdate}>Update Points</button>
    </div>
  );
};

export default PlayerPointsForm;
