import { Link, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Navbar from '@/components/landing/Navbar';
import Footer from '@/components/landing/Footer';
import { SectionHeading, SectionLabel } from '@/components/landing/SectionComponents';
import { sportsHubService } from '@/services/sportsHubService';
import type { TeamSummary } from '@/types/sportsHub';

const TeamsPage = () => {
  const { sportId } = useParams<{ sportId: string }>();
  const [teams, setTeams] = useState<TeamSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sportId) return;

    const load = async () => {
      try {
        setLoading(true);
        setTeams(await sportsHubService.getTeamsBySport(Number(sportId)));
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [sportId]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <section className="py-16">
        <div className="container mx-auto px-4">
          <SectionLabel label="Teams" />
          <SectionHeading>Sport Teams</SectionHeading>

          {loading ? (
            <p className="mt-4 text-muted-foreground">Loading teams...</p>
          ) : (
            <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {teams.map((team) => (
                <Link
                  key={team.teamId}
                  to={`/sports/teams/${team.teamId}`}
                  className="rounded-xl border border-border bg-card p-5 hover:border-primary transition-colors"
                >
                  <h3 className="text-lg font-semibold">{team.teamName}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">Matches: {team.matchesPlayed}</p>
                  <p className="text-sm text-muted-foreground">Wins/Losses: {team.wins}/{team.losses}</p>
                </Link>
              ))}
              {!teams.length && <p className="text-sm text-muted-foreground">No teams available for this sport.</p>}
            </div>
          )}
        </div>
      </section>
      <Footer />
    </div>
  );
};

export default TeamsPage;
