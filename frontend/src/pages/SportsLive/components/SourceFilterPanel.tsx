import type { CricketSourceOption } from '@/types/cricketLive';

type SourceFilterPanelProps = {
  options: CricketSourceOption[];
  selectedValue: string;
  onChange: (value: string) => void;
  loading?: boolean;
};

const getTypeLabel = (type: string) => {
  switch (type.toLowerCase()) {
    case 'series':
      return 'Tournament';
    case 'organization':
      return 'Organization';
    case 'category':
      return 'Category';
    default:
      return type;
  }
};

export default function SourceFilterPanel({
  options,
  selectedValue,
  onChange,
  loading = false,
}: SourceFilterPanelProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-700">Source Filter</p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">Choose a cricket source</h2>
          <p className="text-sm text-slate-500">
            Only UniVerse-related matches are loaded here. Use this to narrow them by tournament, organization, or category.
          </p>
        </div>

        <div className="w-full lg:max-w-md">
          <label htmlFor="cricket-source-filter" className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
            Selected source
          </label>
          <select
            id="cricket-source-filter"
            value={selectedValue}
            onChange={(event) => onChange(event.target.value)}
            disabled={loading}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-700 disabled:cursor-not-allowed disabled:bg-slate-50"
          >
            <option value="">All live sources</option>
            {options.map((option) => (
              <option key={`${option.type}:${option.id}`} value={`${option.type}:${option.id}`}>
                {getTypeLabel(option.type)} - {option.name} ({option.matchCount})
              </option>
            ))}
          </select>
        </div>
      </div>

      {options.length > 0 ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {options.slice(0, 8).map((option) => {
            const value = `${option.type}:${option.id}`;
            const active = value === selectedValue;

            return (
              <button
                key={value}
                type="button"
                onClick={() => onChange(value)}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-slate-100'
                }`}
              >
                {option.name}
              </button>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}
