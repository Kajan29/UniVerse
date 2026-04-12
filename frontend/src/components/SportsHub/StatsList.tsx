import type { StatEntry } from '@/types/sportsHub';

interface StatsListProps {
  stats: StatEntry[];
  emptyLabel?: string;
}

const prettifyStatType = (statType: string) =>
  statType
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (match) => match.toUpperCase());

const StatsList = ({ stats, emptyLabel = 'No stats available.' }: StatsListProps) => {
  if (!stats.length) {
    return <p className="text-sm text-muted-foreground">{emptyLabel}</p>;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {stats.map((stat) => (
        <span
          key={`${stat.statType}-${stat.value}`}
          className="inline-flex items-center rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"
        >
          {prettifyStatType(stat.statType)}: {stat.value}
        </span>
      ))}
    </div>
  );
};

export default StatsList;
