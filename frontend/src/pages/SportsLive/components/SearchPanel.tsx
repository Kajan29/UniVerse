import type { CricketSearchResponse } from '@/types/cricketLive';

type SearchPanelProps = {
  loading: boolean;
  query: string;
  data: CricketSearchResponse | null;
  error: string | null;
};

export default function SearchPanel({ loading, query, data, error }: SearchPanelProps) {
  if (!query.trim()) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4">
        <h2 className="text-lg font-bold text-slate-900">Search Results</h2>
        <p className="text-sm text-slate-500">Teams and players matching "{query}"</p>
      </div>

      {loading ? <p className="text-sm text-slate-500">Searching...</p> : null}
      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      {!loading && !error && data ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-600">Teams</h3>
            {data.teams.length === 0 ? (
              <p className="text-sm text-slate-500">No teams found.</p>
            ) : (
              <ul className="space-y-2">
                {data.teams.map((team) => (
                  <li key={team.teamId} className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-800">
                    <p className="font-semibold">{team.name}</p>
                    <p className="text-xs text-slate-500">{team.shortName}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-slate-600">Players</h3>
            {data.players.length === 0 ? (
              <p className="text-sm text-slate-500">No players found.</p>
            ) : (
              <ul className="space-y-2">
                {data.players.map((player) => (
                  <li key={player.playerId} className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-800">
                    <p className="font-semibold">{player.name}</p>
                    <p className="text-xs text-slate-500">
                      {[player.teamName, player.role].filter(Boolean).join(' · ') || 'Role unavailable'}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
