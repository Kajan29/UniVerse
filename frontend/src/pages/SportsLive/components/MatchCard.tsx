import { Link } from 'react-router-dom';
import type { CricketMatch } from '@/types/cricketLive';

type MatchCardProps = {
  match: CricketMatch;
  isFavorite: boolean;
  onToggleFavorite: (matchId: string) => void;
};

const buildInitial = (teamName: string) => {
  const trimmed = teamName.trim();
  if (!trimmed) {
    return 'TM';
  }

  const parts = trimmed.split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
};

function TeamBadge({ name, shortName, logoUrl }: { name: string; shortName: string; logoUrl?: string | null }) {
  return (
    <div className="flex items-center gap-3">
      {logoUrl ? (
        <img src={logoUrl} alt={name} className="h-10 w-10 rounded-full border border-white/60 object-cover" loading="lazy" />
      ) : (
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-100 text-xs font-bold text-orange-700">
          {buildInitial(shortName || name)}
        </div>
      )}
      <div>
        <p className="text-sm font-semibold text-slate-900">{shortName || name}</p>
        <p className="text-xs text-slate-500">{name}</p>
      </div>
    </div>
  );
}

export default function MatchCard({ match, isFavorite, onToggleFavorite }: MatchCardProps) {
  const teamA = match.teams[0];
  const teamB = match.teams[1];
  const primarySource = match.sources[0];

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="mb-4 flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-sky-700">{match.matchType || 'Cricket'}</p>
          <h3 className="text-base font-bold text-slate-900">{match.name}</h3>
          <p className="text-xs text-slate-500">{match.seriesName || 'International'}</p>
        </div>
        <button
          type="button"
          onClick={() => onToggleFavorite(match.matchId)}
          className="rounded-full border border-slate-200 px-3 py-1 text-xs font-semibold text-slate-700 hover:border-orange-300 hover:text-orange-600"
        >
          {isFavorite ? 'Favorited' : 'Favorite'}
        </button>
      </div>

      {primarySource ? (
        <div className="mb-4 inline-flex rounded-full bg-sky-50 px-3 py-1 text-[11px] font-semibold text-sky-700">
          {primarySource.name}
        </div>
      ) : null}

      <div className="space-y-3">
        {teamA ? (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2">
            <TeamBadge name={teamA.name} shortName={teamA.shortName} logoUrl={teamA.logoUrl} />
            <p className="text-sm font-bold text-slate-900">{teamA.scoreText}</p>
          </div>
        ) : null}

        {teamB ? (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2">
            <TeamBadge name={teamB.name} shortName={teamB.shortName} logoUrl={teamB.logoUrl} />
            <p className="text-sm font-bold text-slate-900">{teamB.scoreText}</p>
          </div>
        ) : null}
      </div>

      <div className="mt-4 space-y-1">
        <p className="text-sm font-medium text-emerald-700">{match.status}</p>
        <p className="text-xs text-slate-500">{match.venue || 'Venue to be announced'}</p>
      </div>

      <Link
        to={`/sports/cricket/matches/${match.matchId}`}
        className="mt-4 inline-flex rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-700"
      >
        View Match Details
      </Link>
    </article>
  );
}
