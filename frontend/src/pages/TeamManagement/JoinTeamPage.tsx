import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Shield, Users2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import Navbar from '@/components/landing/Navbar';
import { Button } from '@/components/ui/button';
import { teamManagementService } from '../../services/teamManagementService';
import { useAuth } from '../../context/AuthContext';
import type { JoinRequest, TeamInfo } from '../../types/teamManagement';

const normalizeStatus = (status?: string) => (status ?? '').trim().toLowerCase();
const isPending = (status?: string) => normalizeStatus(status) === 'pending';

const statusClass = (status?: string) => {
  const normalized = normalizeStatus(status);
  if (normalized === 'pending') return 'bg-amber-50 text-amber-800 border border-amber-200';
  if (normalized === 'approved') return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
  if (normalized === 'rejected') return 'bg-rose-50 text-rose-700 border border-rose-200';
  return 'bg-slate-100 text-slate-700 border border-slate-200';
};

const sortRequestsByLatest = (requests: JoinRequest[]) =>
  [...requests].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

export default function JoinTeamPage() {
  const { user } = useAuth();
  const [teams, setTeams] = useState<TeamInfo[]>([]);
  const [selectedSport, setSelectedSport] = useState<string>('All');
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [requestsLoadWarning, setRequestsLoadWarning] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [myRequests, setMyRequests] = useState<JoinRequest[]>([]);
  const [form, setForm] = useState({ teamId: 0, additionalInfo: '' });
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      setLoadError(null);
      setRequestsLoadWarning(null);
      try {
        const [teamsResult, requestsResult] = await Promise.allSettled([
          teamManagementService.getAllTeams(),
          teamManagementService.getMyJoinRequests(),
        ]);

        const allTeams = teamsResult.status === 'fulfilled' ? teamsResult.value : [];
        const requests = requestsResult.status === 'fulfilled' ? sortRequestsByLatest(requestsResult.value) : [];

        setTeams(allTeams);
        setMyRequests(requests);

        if (teamsResult.status === 'rejected') {
          setLoadError(teamsResult.reason?.response?.data?.message || 'Failed to load teams.');
        }

        if (requestsResult.status === 'rejected') {
          setRequestsLoadWarning('Request history is temporarily unavailable. You can still apply to join a team.');
        }

        const firstTeam = allTeams[0];

        if (allTeams.length > 0) {
          setSelectedTeamId(firstTeam.id);
          setForm((prev) => ({
            ...prev,
            teamId: firstTeam.id,
          }));
        }
      } catch (error: any) {
        setLoadError(error?.response?.data?.message || 'Failed to load teams and requests.');
      } finally {
        setIsLoading(false);
      }
    };

    load();
  }, [user?.id]);

  const sports = useMemo(() => {
    const uniqueSports = Array.from(new Set(teams.map((team) => team.sportType))).sort((a, b) => a.localeCompare(b));
    return ['All', ...uniqueSports];
  }, [teams]);

  const filteredTeams = useMemo(() => {
    if (selectedSport === 'All') return teams;
    return teams.filter((team) => team.sportType === selectedSport);
  }, [teams, selectedSport]);

  useEffect(() => {
    if (filteredTeams.length === 0) {
      setSelectedTeamId(null);
      setForm((prev) => ({ ...prev, teamId: 0 }));
      return;
    }

    const stillVisible = selectedTeamId && filteredTeams.some((team) => team.id === selectedTeamId);
    if (!stillVisible) {
      const nextTeam = filteredTeams[0];
      setSelectedTeamId(nextTeam.id);
      setForm((prev) => ({ ...prev, teamId: nextTeam.id }));
    }
  }, [filteredTeams, selectedSport, selectedTeamId]);

  const selectedTeam = useMemo(
    () => filteredTeams.find((team) => team.id === selectedTeamId) ?? null,
    [filteredTeams, selectedTeamId],
  );

  const latestRequestForSelectedTeam = useMemo(() => {
    if (!selectedTeam) return null;
    return myRequests.find((request) => request.teamId === selectedTeam.id) ?? null;
  }, [myRequests, selectedTeam]);

  const selectedTeamPendingRequest = useMemo(() => {
    if (!selectedTeam) return null;
    return myRequests.find((request) => request.teamId === selectedTeam.id && isPending(request.status)) ?? null;
  }, [myRequests, selectedTeam]);

  const anyPendingRequest = useMemo(
    () => myRequests.find((request) => isPending(request.status)) ?? null,
    [myRequests],
  );

  const isSingleSportMode = sports.length <= 2;

  const latestFiveRequests = useMemo(() => myRequests.slice(0, 5), [myRequests]);

  const submitRequest = async () => {
    if (!selectedTeam) {
      setFeedback({ type: 'error', message: 'Please select a team first.' });
      return;
    }

    if (anyPendingRequest) {
      setFeedback({ type: 'error', message: 'You already have a pending join request. Wait until President reviews it.' });
      return;
    }



    setIsSubmitting(true);
    setFeedback(null);

    try {
      await teamManagementService.createJoinRequest({
        teamId: selectedTeam.id,
        additionalInfo: form.additionalInfo.trim() || undefined,
      });

      const refreshedRequests = sortRequestsByLatest(await teamManagementService.getMyJoinRequests());
      setMyRequests(refreshedRequests);

      setFeedback({ type: 'success', message: `Join request submitted for ${selectedTeam.name}. Status: Pending.` });
      setForm((prev) => ({ ...prev, additionalInfo: '' }));
    } catch (error: any) {
      setFeedback({ type: 'error', message: error?.response?.data?.message || 'Failed to submit request.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f8fafc_0%,#edf2f9_70%,#e8eff8_100%)]">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 pt-24 pb-10">
        <div className="space-y-6">
          <section className="overflow-hidden rounded-3xl bg-gradient-to-r from-[#0f2748] via-[#1a4679] to-[#13564a] text-white shadow-[0_18px_34px_rgba(14,44,79,0.25)]">
            <div className="grid lg:grid-cols-[minmax(0,1fr)_420px]">
              <div className="px-6 py-6 md:px-8 md:py-7">
                <p className="text-[0.74rem] uppercase tracking-[0.08em] text-white/85">Sports Team Portal</p>
                <h1 className="mt-2 text-[1.9rem] leading-[1.15]">Join a Team</h1>
                <p className="mt-2 text-white/90">
                  Choose the team, submit your details, and wait for President approval. Until approval or rejection, your request stays in Pending.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button asChild variant="orangeOutline" className="h-9 px-4 text-xs bg-white/95 hover:bg-white">
                    <Link to="/sports">Back to Sports</Link>
                  </Button>
                  <Button asChild variant="navGhost" className="h-9 px-4 text-xs border-white/50 hover:bg-white/10">
                    <Link to="/team-management/request-status">My Request Status</Link>
                  </Button>
                </div>
              </div>
              <div className="border-t border-white/20 bg-white/10 px-5 py-5 lg:border-l lg:border-t-0">
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-2xl border border-white/35 bg-white/15 px-3 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-wide">Teams</p>
                    <p className="mt-1 text-base font-black">{teams.length}</p>
                  </div>
                  <div className="rounded-2xl border border-white/35 bg-white/15 px-3 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-wide">Sports</p>
                    <p className="mt-1 text-base font-black">{Math.max(sports.length - 1, 0)}</p>
                  </div>
                  <div className="rounded-2xl border border-white/35 bg-white/15 px-3 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-wide">Pending</p>
                    <p className="mt-1 text-base font-black">{myRequests.filter((r) => isPending(r.status)).length}</p>
                  </div>
                </div>
                {requestsLoadWarning && (
                  <p className="mt-3 rounded-lg border border-white/35 bg-white/15 px-3 py-2 text-xs text-white/90">
                    {requestsLoadWarning}
                  </p>
                )}
              </div>
            </div>
          </section>

          {loadError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {loadError}
            </div>
          )}

          {anyPendingRequest && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              You currently have a pending request for {anyPendingRequest.teamName || `Team #${anyPendingRequest.teamId}`}. You can submit a new request only after President approval or rejection.
            </div>
          )}

          <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px] items-start">
            <section className="rounded-3xl border border-[#dce7f3] bg-white p-5 shadow-[0_8px_18px_rgba(15,40,72,0.08)]">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h3 className="text-lg font-black text-[#11203a] tracking-tight">Select Team</h3>
                  <p className="text-sm text-[#5f6f88]">Pick your sport and choose one team to apply.</p>
                </div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[#dce7f3] bg-[#f7fbff] px-3 py-2 text-xs font-bold text-[#1a4679]">
                  <Users2 size={14} className="text-[#1a4679]" />
                  {filteredTeams.length} teams visible
                </div>
              </div>

              {!isSingleSportMode ? (
                <div className="mt-5 flex flex-wrap gap-2">
                  {sports.map((sport) => {
                    const active = sport === selectedSport;
                    return (
                      <button
                        key={sport}
                        type="button"
                        onClick={() => setSelectedSport(sport)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${active
                            ? 'border-orange-300 bg-orange-50 text-orange-700'
                            : 'border-slate-300 bg-white text-slate-700 hover:border-orange-200 hover:bg-orange-50'
                          }`}
                      >
                        {sport}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-5 flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                  <Info size={14} className="text-slate-500" />
                  Only one sport is available right now. Team list is shown directly.
                </div>
              )}

              {isLoading ? (
                <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center">
                  <p className="text-sm font-semibold text-slate-600">Loading teams...</p>
                </div>
              ) : (
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {filteredTeams.map((team) => {
                    const active = team.id === selectedTeamId;
                    const myLatest = myRequests.find((request) => request.teamId === team.id);
                    return (
                      <button
                        key={team.id}
                        type="button"
                        onClick={() => {
                          setSelectedTeamId(team.id);
                          setForm((prev) => ({ ...prev, teamId: team.id }));
                        }}
                        className={`rounded-2xl border p-4 text-left transition-all ${active
                            ? 'border-orange-300 bg-orange-50/70 shadow-sm ring-2 ring-orange-200'
                            : 'border-slate-200 bg-white hover:border-orange-200 hover:bg-orange-50/40'
                          }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-base font-black text-[#11203a]">{team.name}</p>
                            <p className="mt-1 text-xs text-[#5f6f88]">{team.sportType}</p>
                          </div>
                          {active && <CheckCircle2 size={18} className="shrink-0 text-orange-600" />}
                        </div>

                        <div className="mt-3 space-y-1.5 text-xs text-[#5f6f88]">
                          <p><span className="font-semibold text-[#11203a]">Captain:</span> {team.captainName || 'Not assigned'}</p>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-[#f7fbff] px-2 py-1 text-[11px] font-semibold text-[#1a4679]">
                            <Users2 size={12} className="text-[#1a4679]" />
                            {team.memberCount ?? 0} members
                          </div>
                          {myLatest && (
                            <span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${statusClass(myLatest.status)}`}>
                              {myLatest.status}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {!isLoading && filteredTeams.length === 0 && (
                <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
                  <p className="text-sm font-bold text-slate-700">No teams available right now.</p>
                  <p className="mt-1 text-xs text-slate-500">Please check again later.</p>
                </div>
              )}
            </section>

            <section className="space-y-4 xl:sticky xl:top-24">
              <div className="rounded-3xl border border-[#dce7f3] bg-white p-5 shadow-[0_8px_18px_rgba(15,40,72,0.08)]">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 text-white grid place-items-center shadow-lg">
                    <Shield size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-[#11203a] tracking-tight">Application Form</h3>
                    <p className="text-xs text-[#5f6f88]">Fill details and submit for President review</p>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[#5f6f88]">Team</label>
                  <select
                    value={selectedTeamId ?? ''}
                    onChange={(e) => {
                      const teamId = Number(e.target.value);
                      if (!Number.isFinite(teamId)) return;
                      setSelectedTeamId(teamId);
                      setForm((prev) => ({ ...prev, teamId }));
                    }}
                    className="w-full border border-[#dce7f3] rounded-xl px-3 py-2.5 text-sm bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-200 outline-none"
                  >
                    <option value="" disabled>Select a team</option>
                    {filteredTeams.map((team) => (
                      <option key={team.id} value={team.id}>{team.sportType} - {team.name}</option>
                    ))}
                  </select>

                  <div className="rounded-xl border border-[#dce7f3] bg-[#f9fbff] px-3 py-2 text-sm">
                    <p className="text-[11px] uppercase tracking-[0.12em] text-[#5f6f88] font-bold">Selected Team</p>
                    <p className="mt-1 font-bold text-[#11203a]">{selectedTeam?.name || 'Choose a team'}</p>
                    <p className="text-xs text-[#5f6f88] mt-0.5">{selectedTeam?.sportType || 'No sport selected yet'}</p>
                  </div>

                  {selectedTeamPendingRequest && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-amber-800">
                      <div className="flex items-start gap-2">
                        <AlertCircle size={16} className="mt-0.5 shrink-0" />
                        <div>
                          <p className="text-sm font-bold">Pending request exists</p>
                          <p className="text-xs mt-0.5">Wait until President approves or rejects this request.</p>
                        </div>
                      </div>
                    </div>
                  )}


                  <textarea
                    className="w-full border border-[#dce7f3] rounded-xl px-3 py-2.5 text-sm focus:border-orange-400 focus:ring-2 focus:ring-orange-200 outline-none"
                    rows={4}
                    placeholder="Additional information (optional)"
                    value={form.additionalInfo}
                    onChange={(e) => setForm({ ...form, additionalInfo: e.target.value })}
                  />
                </div>

                <button
                  disabled={!selectedTeam || isSubmitting || !!anyPendingRequest}
                  className="mt-4 w-full rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 px-4 py-2.5 text-sm font-bold text-white hover:from-orange-600 hover:to-orange-700 disabled:opacity-60 disabled:cursor-not-allowed shadow-lg transition-all"
                  onClick={submitRequest}
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Join Request'}
                </button>

                {feedback && (
                  <p
                    className={`mt-3 rounded-lg px-3 py-2 text-sm ${feedback.type === 'success'
                        ? 'border border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border border-rose-200 bg-rose-50 text-rose-700'
                      }`}
                  >
                    {feedback.message}
                  </p>
                )}
              </div>

              <div className="rounded-3xl border border-[#dce7f3] bg-white p-5 shadow-[0_8px_18px_rgba(15,40,72,0.08)]">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-[#11203a] uppercase tracking-[0.1em]">My Recent Requests</h3>
                  <span className="text-xs font-semibold text-[#5f6f88]">{myRequests.length} total</span>
                </div>

                <div className="mt-3 space-y-2">
                  {latestFiveRequests.map((request) => (
                    <div key={request.id} className="rounded-xl border border-[#dce7f3] p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#11203a] truncate">{request.teamName || `Team #${request.teamId}`}</p>
                        <span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${statusClass(request.status)}`}>
                          {request.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#5f6f88]">{new Date(request.createdAt).toLocaleString()}</p>
                    </div>
                  ))}
                  {latestFiveRequests.length === 0 && (
                    <p className="text-sm text-[#5f6f88]">No requests submitted yet.</p>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
