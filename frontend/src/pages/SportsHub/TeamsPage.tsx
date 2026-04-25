import { useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { Shield, Users } from 'lucide-react';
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
    <div className="min-h-screen bg-[linear-gradient(180deg,#fff8ef_0%,#fff_18%,#f8fbff_100%)]">
      <Navbar />
      <section className="py-16">
        <div className="container mx-auto px-4">
          <SectionLabel label="Teams" />
          <SectionHeading>Full Team Roster</SectionHeading>
          <p className="mt-2 max-w-2xl text-sm text-slate-500">
            Every team, total students, captain, record, and each student&apos;s position in one page.
          </p>

          {loading ? (
            <p className="mt-4 text-muted-foreground">Loading teams...</p>
          ) : (
            <div className="mt-8 grid gap-5 lg:grid-cols-2">
              {teams.map((team) => {
                const members = team.members ?? [];

                return (
                  <div
                    key={team.teamId}
                    className="rounded-[1.6rem] border border-[#efe0d2] bg-[linear-gradient(180deg,#fff_0%,#fff9f3_100%)] p-6 shadow-[0_16px_35px_rgba(211,128,44,0.08)] transition-all hover:-translate-y-1 hover:border-orange-200"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-2xl font-semibold text-slate-900">{team.teamName}</h3>
                        <p className="mt-2 inline-flex items-center gap-2 text-sm text-slate-600">
                          <Shield size={14} /> Captain: {team.captainName}
                        </p>
                      </div>
                      <span className="rounded-full bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                        {team.wins}W/{team.losses}L
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-600">
                      <span className="rounded-full bg-orange-50 px-3 py-1 font-medium text-orange-700">
                        {team.memberCount} students
                      </span>
                      <span className="rounded-full bg-blue-50 px-3 py-1 font-medium text-blue-700">
                        {team.matchesPlayed} matches
                      </span>
                    </div>

                    <div className="mt-5 rounded-[1.2rem] border border-[#efe2d6] bg-white/90 p-4">
                      <div className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                        <Users size={16} />
                        Students and Positions
                      </div>
                      <div className="mt-4 space-y-2">
                        {members.map((member) => (
                          <div
                            key={`${team.teamId}-${member.playerId}`}
                            className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2"
                          >
                            <span className="font-medium text-slate-800">{member.playerName}</span>
                            <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-700">
                              {member.role}
                            </span>
                          </div>
                        ))}
                        {!members.length && (
                          <p className="text-sm text-slate-500">No students added to this team yet.</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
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
