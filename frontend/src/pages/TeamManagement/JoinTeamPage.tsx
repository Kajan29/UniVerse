import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Layers3, Shield, Users2 } from 'lucide-react';
import TeamModuleShell from './TeamModuleShell';
import { teamManagementService } from '../../services/teamManagementService';
import { useAuth } from '../../context/AuthContext';
import type { TeamInfo } from '../../types/teamManagement';

export default function JoinTeamPage() {
	const { user } = useAuth();
	const [teams, setTeams] = useState<TeamInfo[]>([]);
	const [selectedSport, setSelectedSport] = useState<string>('All');
	const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [form, setForm] = useState({ name: '', phone: '', sportType: '', teamId: 0, message: '' });
	const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

	useEffect(() => {
		const load = async () => {
			const allTeams = await teamManagementService.getAllTeams();
			setTeams(allTeams);

			const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim();
			const firstTeam = allTeams[0];

			if (allTeams.length > 0) {
				setSelectedTeamId(firstTeam.id);
				setForm((prev) => ({
					...prev,
					name: prev.name || displayName,
					phone: prev.phone || (user?.phoneNumber || ''),
					teamId: firstTeam.id,
					sportType: firstTeam.sportType,
				}));
			} else {
				setForm((prev) => ({
					...prev,
					name: prev.name || displayName,
					phone: prev.phone || (user?.phoneNumber || ''),
				}));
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
			setForm((prev) => ({ ...prev, teamId: 0, sportType: selectedSport === 'All' ? '' : selectedSport }));
			return;
		}

		const stillVisible = selectedTeamId && filteredTeams.some((team) => team.id === selectedTeamId);
		if (!stillVisible) {
			const nextTeam = filteredTeams[0];
			setSelectedTeamId(nextTeam.id);
			setForm((prev) => ({ ...prev, teamId: nextTeam.id, sportType: nextTeam.sportType }));
		}
	}, [filteredTeams, selectedSport, selectedTeamId]);

	const selectedTeam = useMemo(
		() => filteredTeams.find((team) => team.id === selectedTeamId) ?? null,
		[filteredTeams, selectedTeamId],
	);

	const submitRequest = async () => {
		if (!selectedTeam) {
			setFeedback({ type: 'error', message: 'Please select a team first.' });
			return;
		}

		if (!form.name.trim() || !form.phone.trim()) {
			setFeedback({ type: 'error', message: 'Student name and phone number are required.' });
			return;
		}

		setIsSubmitting(true);
		setFeedback(null);

		try {
			await teamManagementService.createJoinRequest({
				name: form.name.trim(),
				phone: form.phone.trim(),
				sportType: selectedTeam.sportType,
				teamId: selectedTeam.id,
				message: form.message.trim() || undefined,
			});

			setFeedback({ type: 'success', message: `Request submitted for ${selectedTeam.name}.` });
			setForm((prev) => ({ ...prev, message: '' }));
		} catch (error: any) {
			setFeedback({ type: 'error', message: error?.response?.data?.message || 'Failed to submit request.' });
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<TeamModuleShell title="Join Team" subtitle="Explore sports teams and send your join request for approval">
			<div className="space-y-5">
				<section className="rounded-3xl border border-slate-200 bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-500 px-6 py-6 text-white shadow-xl shadow-indigo-200">
					<p className="text-[10px] font-black uppercase tracking-[0.22em] text-blue-100">Student Sports Hub</p>
					<h2 className="mt-2 text-2xl font-black tracking-tight">Choose a Sport, Compare Teams, Send Request</h2>
					<p className="mt-2 text-sm text-blue-100 max-w-3xl">
						First review team details sport-wise. Then send your join request to the team you prefer. Your request can be approved by team leadership.
					</p>
					<div className="mt-4 grid gap-3 sm:grid-cols-3">
						<div className="rounded-2xl border border-blue-300/60 bg-white/10 px-4 py-3">
							<p className="text-[10px] font-black uppercase tracking-[0.12em] text-blue-100">Total Teams</p>
							<p className="mt-1 text-xl font-black">{teams.length}</p>
						</div>
						<div className="rounded-2xl border border-blue-300/60 bg-white/10 px-4 py-3">
							<p className="text-[10px] font-black uppercase tracking-[0.12em] text-blue-100">Sports Covered</p>
							<p className="mt-1 text-xl font-black">{Math.max(sports.length - 1, 0)}</p>
						</div>
						<div className="rounded-2xl border border-blue-300/60 bg-white/10 px-4 py-3">
							<p className="text-[10px] font-black uppercase tracking-[0.12em] text-blue-100">Approval Flow</p>
							<p className="mt-1 text-sm font-bold">President or Secretary</p>
						</div>
					</div>
				</section>

				<div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px] items-start">
					<section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
						<div className="flex items-center justify-between gap-3 flex-wrap">
							<div>
								<h3 className="text-lg font-black text-slate-900 tracking-tight">Team Directory</h3>
								<p className="text-sm text-slate-500">Browse teams by sport and select one to request joining.</p>
							</div>
							<div className="inline-flex items-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600">
								<Layers3 size={14} className="text-blue-600" />
								{filteredTeams.length} teams visible
							</div>
						</div>

						<div className="mt-4 flex flex-wrap gap-2">
							{sports.map((sport) => {
								const active = sport === selectedSport;
								return (
									<button
										key={sport}
										type="button"
										onClick={() => setSelectedSport(sport)}
										className={`rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
											active
												? 'border-indigo-500 bg-indigo-600 text-white'
												: 'border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:text-blue-700'
										}`}
									>
										{sport}
									</button>
								);
							})}
						</div>

						<div className="mt-5 grid gap-3 sm:grid-cols-2">
							{filteredTeams.map((team) => {
								const active = team.id === selectedTeamId;
								return (
									<button
										key={team.id}
										type="button"
										onClick={() => {
											setSelectedTeamId(team.id);
											setForm((prev) => ({ ...prev, teamId: team.id, sportType: team.sportType }));
										}}
										className={`rounded-2xl border p-4 text-left transition-all ${
											active
												? 'border-blue-500 bg-blue-50/70 shadow-sm shadow-blue-100'
												: 'border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/40'
										}`}
									>
										<div className="flex items-start justify-between gap-3">
											<div>
												<p className="text-sm font-black text-slate-900">{team.name}</p>
												<p className="text-xs mt-1 text-slate-500">{team.sportType}</p>
											</div>
											{active && <CheckCircle2 size={18} className="text-indigo-600 shrink-0" />}
										</div>

										<div className="mt-3 space-y-1.5 text-xs text-slate-600">
											<p><span className="font-semibold text-slate-700">Captain:</span> {team.captainName || 'Not assigned'}</p>
											<p><span className="font-semibold text-slate-700">Coach:</span> {team.coachName || 'Not assigned'}</p>
										</div>

										<div className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600">
											<Users2 size={12} className="text-blue-600" />
											{team.memberCount ?? 0} active members
										</div>
									</button>
								);
							})}
						</div>

						{filteredTeams.length === 0 && (
							<div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
								<p className="text-sm font-bold text-slate-500">No teams found for this sport filter.</p>
								<p className="text-xs text-slate-400 mt-1">Try switching to another sport.</p>
							</div>
						)}
					</section>

					<section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-24">
						<div className="flex items-center gap-3">
							<div className="h-10 w-10 rounded-xl bg-indigo-600 text-white grid place-items-center">
								<Shield size={18} />
							</div>
							<div>
								<h3 className="text-base font-black text-slate-900 tracking-tight">Join Request Form</h3>
								<p className="text-xs text-slate-500">Send request for selected team</p>
							</div>
						</div>

						<div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
							<p className="text-[11px] uppercase tracking-[0.12em] text-slate-400 font-bold">Selected Team</p>
							<p className="mt-1 font-bold text-slate-900">{selectedTeam?.name || 'Choose a team from directory'}</p>
							<p className="text-xs text-slate-500 mt-0.5">{selectedTeam?.sportType || 'No sport selected yet'}</p>
						</div>

						<div className="mt-4 space-y-3">
							<input
								className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
								placeholder="Student Name"
								value={form.name}
								onChange={(e) => setForm({ ...form, name: e.target.value })}
							/>
							<input
								className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
								placeholder="Phone Number"
								value={form.phone}
								onChange={(e) => setForm({ ...form, phone: e.target.value })}
							/>
							<textarea
								className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 outline-none"
								rows={4}
								placeholder="Why do you want to join this team? (optional)"
								value={form.message}
								onChange={(e) => setForm({ ...form, message: e.target.value })}
							/>
						</div>

						<button
							disabled={!selectedTeam || isSubmitting}
							className="mt-4 w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed"
							onClick={submitRequest}
						>
							{isSubmitting ? 'Submitting...' : 'Submit Join Request'}
						</button>

						{feedback && (
							<p
								className={`mt-3 rounded-lg px-3 py-2 text-sm ${
									feedback.type === 'success' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
								}`}
							>
								{feedback.message}
							</p>
						)}
					</section>
				</div>
			</div>
		</TeamModuleShell>
	);
}
