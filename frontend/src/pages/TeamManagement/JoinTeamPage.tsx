import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, Shield, Users2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import Navbar from '@/components/landing/Navbar';
import { Button } from '@/components/ui/button';
import { teamManagementService } from '../../services/teamManagementService';
import { useAuth } from '../../context/AuthContext';
import type { JoinRequest, TeamInfo } from '../../types/teamManagement';

const statusClass: Record<string, string> = {
  Pending: 'bg-amber-50 text-amber-700 border border-amber-200',
  Approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border border-rose-200',
};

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
        const requests = requestsResult.status === 'fulfilled' ? requestsResult.value : [];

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
    return myRequests.find((request) => request.teamId === selectedTeam.id && request.status === 'Pending') ?? null;
  }, [myRequests, selectedTeam]);

  const anyPendingRequest = useMemo(
    () => myRequests.find((request) => request.status === 'Pending') ?? null,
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

      const refreshedRequests = await teamManagementService.getMyJoinRequests();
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
    <div className="min-h-screen bg-background">
      <Navbar />
      <main className="container mx-auto px-4 pt-24 pb-10">
        <div className="space-y-6">
          <section className="rounded-3xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="grid lg:grid-cols-[minmax(0,1fr)_420px]">
              <div className="px-6 py-6 md:px-8 md:py-7">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">Sports Team Portal</p>
                <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-900">Join a Team</h1>
                <p className="mt-2 max-w-2xl text-sm text-slate-600">
                  Choose the team, submit your details, and wait for President approval. Until approval or rejection, your request stays in Pending.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button asChild variant="outline" className="h-9 px-3 text-xs">
                    <Link to="/sports">Back to Sports</Link>
                  </Button>
                  <Button asChild variant="outline" className="h-9 px-3 text-xs">
                    <Link to="/team-management/request-status">My Request Status</Link>
                  </Button>
                </div>
              </div>
              <div className="border-t lg:border-t-0 lg:border-l border-slate-200 bg-slate-50/80 px-5 py-5">
                <div className="grid grid-cols-3 gap-2">
                  <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Teams</p>
                    <p className="mt-1 text-base font-black text-slate-900">{teams.length}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Sports</p>
                    <p className="mt-1 text-base font-black text-slate-900">{Math.max(sports.length - 1, 0)}</p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Pending</p>
                    <p className="mt-1 text-base font-black text-amber-700">{myRequests.filter((r) => r.status === 'Pending').length}</p>
                  </div>
                </div>
                {requestsLoadWarning && (
                  <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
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
            <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h3 className="text-lg font-black text-slate-900 tracking-tight">Select Team</h3>
                  <p className="text-sm text-slate-500">Pick your sport and choose one team to apply.</p>
                </div>
                <div className="inline-flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600">
                  <Users2 size={14} className="text-blue-600" />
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
                            ? 'border-slate-800 bg-slate-800 text-white'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                          }`}
                      >
                        {sport}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 flex items-center gap-2">
                  <Info size={14} className="text-slate-500" />
                  Only one sport is available right now. Team list is shown directly.
                </div>
              )}

              {isLoading ? (
                <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center">
                  <p className="text-sm font-semibold text-slate-500">Loading teams...</p>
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
                            ? 'border-slate-900 bg-slate-50 shadow-sm ring-2 ring-slate-200'
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                          }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-base font-black text-slate-900">{team.name}</p>
                            <p className="text-xs mt-1 text-slate-500">{team.sportType}</p>
                          </div>
                          {active && <CheckCircle2 size={18} className="text-slate-800 shrink-0" />}
                        </div>

                        <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                          <p><span className="font-semibold text-slate-700">Captain:</span> {team.captainName || 'Not assigned'}</p>
                          <p><span className="font-semibold text-slate-700">Coach:</span> {team.coachName || 'Not assigned'}</p>
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2">
                          <div className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600">
                            <Users2 size={12} className="text-blue-600" />
                            {team.memberCount ?? 0} members
                          </div>
                          {myLatest && (
                            <span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${statusClass[myLatest.status] || 'bg-slate-100 text-slate-700 border border-slate-200'}`}>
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
                  <p className="text-sm font-bold text-slate-500">No teams available right now.</p>
                  <p className="text-xs text-slate-400 mt-1">Please check again later.</p>
                </div>
              )}
            </section>

            <section className="space-y-4 xl:sticky xl:top-24">
              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-slate-900 text-white grid place-items-center">
                    <Shield size={18} />
                  </div>
                  <div>
                    <h3 className="text-base font-black text-slate-900 tracking-tight">Application Form</h3>
                    <p className="text-xs text-slate-500">Fill details and submit for President review</p>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  <label className="block text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">Team</label>
                  <select
                    value={selectedTeamId ?? ''}
                    onChange={(e) => {
                      const teamId = Number(e.target.value);
                      if (!Number.isFinite(teamId)) return;
                      setSelectedTeamId(teamId);
                      setForm((prev) => ({ ...prev, teamId }));
                    }}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:border-slate-600 focus:ring-2 focus:ring-slate-200 outline-none"
                  >
                    <option value="" disabled>Select a team</option>
                    {filteredTeams.map((team) => (
                      <option key={team.id} value={team.id}>{team.sportType} - {team.name}</option>
                    ))}
                  </select>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                    <p className="text-[11px] uppercase tracking-[0.12em] text-slate-400 font-bold">Selected Team</p>
                    <p className="mt-1 font-bold text-slate-900">{selectedTeam?.name || 'Choose a team'}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{selectedTeam?.sportType || 'No sport selected yet'}</p>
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
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:border-slate-600 focus:ring-2 focus:ring-slate-200 outline-none"
                    rows={4}
                    placeholder="Additional information (optional)"
                    value={form.additionalInfo}
                    onChange={(e) => setForm({ ...form, additionalInfo: e.target.value })}
                  />
                </div>

                <button
                  disabled={!selectedTeam || isSubmitting || !!anyPendingRequest}
                  className="mt-4 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-60 disabled:cursor-not-allowed"
                  onClick={submitRequest}
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Join Request'}
                </button>

                {feedback && (
                  <p
                    className={`mt-3 rounded-lg px-3 py-2 text-sm ${feedback.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                  >
                    {feedback.message}
                  </p>
                )}
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-900 uppercase tracking-[0.1em]">My Recent Requests</h3>
                  <span className="text-xs font-semibold text-slate-500">{myRequests.length} total</span>
                </div>

                <div className="mt-3 space-y-2">
                  {latestFiveRequests.map((request) => (
                    <div key={request.id} className="rounded-xl border border-slate-200 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900 truncate">{request.teamName || `Team #${request.teamId}`}</p>
                        <span className={`rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wide ${statusClass[request.status] || 'bg-slate-100 text-slate-700 border border-slate-200'}`}>
                          {request.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">{new Date(request.createdAt).toLocaleString()}</p>
                    </div>
                  ))}
                  {latestFiveRequests.length === 0 && (
                    <p className="text-sm text-slate-500">No requests submitted yet.</p>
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
