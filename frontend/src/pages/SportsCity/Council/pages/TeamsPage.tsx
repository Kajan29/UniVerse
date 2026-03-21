import React, { useEffect, useState } from 'react';
import CouncilPageShell from '../CouncilPageShell';
import sportsCouncilService, { CouncilTeamItem } from '../../../../services/sportsCouncilService';

const TeamsPage: React.FC = () => {
  const [teams, setTeams] = useState<CouncilTeamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        setTeams(await sportsCouncilService.getTeams());
        setError(null);
      } catch (err: any) {
        setError(err?.response?.data?.message || 'Failed to load teams.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return (
    <CouncilPageShell
      title="Team and Captain Module"
      description="Manage team structure, player groups, and captain-led performance feedback with controlled team points."
    >
      <section className="council-card">
        <h3>Team Overview</h3>
        <p>Captains can submit team performance feedback while council leaders monitor outcomes.</p>
        {error && <div className="text-rose-700 font-semibold mt-3">{error}</div>}
        {loading ? (
          <div className="mt-3">Loading teams...</div>
        ) : (
          <table className="council-table">
            <thead>
              <tr>
                <th>Team</th>
                <th>Captain</th>
                <th>Players</th>
                <th>Team Points</th>
              </tr>
            </thead>
            <tbody>
              {teams.map((team) => (
                <tr key={team.id}>
                  <td>{team.team}</td>
                  <td>{team.captain}</td>
                  <td>{team.players}</td>
                  <td className="font-bold text-blue-700">{team.teamPoints}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </CouncilPageShell>
  );
};

export default TeamsPage;
