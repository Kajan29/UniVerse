import { useState } from 'react';
import { Plus, X, Maximize2 } from 'lucide-react';
import { cn } from '../../../../utils/cn';
import { EntranceSide, RoomConfig, RoomShape, ROOM_COLORS, ROOM_PRESETS } from './types';

const formatMinutesAsTime = (minutes: number): string => {
  // Clamp to a valid day range before converting back to HH:mm.
  const safeMinutes = Math.max(0, Math.min(1439, minutes));
  const hours = Math.floor(safeMinutes / 60);
  const mins = safeMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
};

const parseTimeToMinutes = (value: string): number | null => {
  // Keep the modal strict: only well-formed 24-hour values are accepted.
  const [hourPart, minutePart] = value.split(':');
  const hour = Number(hourPart);
  const minute = Number(minutePart);

  if (!Number.isInteger(hour) || !Number.isInteger(minute)) {
    return null;
  }

  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) {
    return null;
  }

  return (hour * 60) + minute;
};

interface CreateRoomModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (room: Omit<RoomConfig, 'id' | 'furniture' | 'createdAt' | 'updatedAt'>) => Promise<void> | void;
}

const shapes: { id: RoomShape; label: string; icon: React.ReactNode }[] = [
  {
    id: 'rectangle',
    label: 'Rectangle',
    icon: (
      <svg width="40" height="30" viewBox="0 0 40 30">
        <rect x="2" y="2" width="36" height="26" rx="2" fill="currentColor" opacity={0.2} stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
  {
    id: 'l-shape',
    label: 'L-Shape',
    icon: (
      <svg width="40" height="30" viewBox="0 0 40 30">
        <path d="M2 2h20v14H14v12H2z" fill="currentColor" opacity={0.2} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'u-shape',
    label: 'U-Shape',
    icon: (
      <svg width="40" height="30" viewBox="0 0 40 30">
        <path d="M2 2h10v18h16V2h10v26H2z" fill="currentColor" opacity={0.2} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    id: 'circle',
    label: 'Oval',
    icon: (
      <svg width="40" height="30" viewBox="0 0 40 30">
        <ellipse cx="20" cy="15" rx="18" ry="13" fill="currentColor" opacity={0.2} stroke="currentColor" strokeWidth="1.5" />
      </svg>
    ),
  },
];

const entranceOptions: { id: EntranceSide; label: string }[] = [
  { id: 'top', label: 'Top' },
  { id: 'right', label: 'Right' },
  { id: 'bottom', label: 'Bottom' },
  { id: 'left', label: 'Left' },
];

export const CreateRoomModal = ({ open, onClose, onCreate }: CreateRoomModalProps) => {
  const [name, setName] = useState('');
  const [shape, setShape] = useState<RoomShape>('rectangle');
  const [entranceSide, setEntranceSide] = useState<EntranceSide>('bottom');
  const [color, setColor] = useState(ROOM_COLORS[0]);
  const [presetIdx, setPresetIdx] = useState(1);
  const [customW, setCustomW] = useState(600);
  const [customH, setCustomH] = useState(400);
  const [useCustom, setUseCustom] = useState(false);
  const [availableFrom, setAvailableFrom] = useState('09:00');
  const [availableTo, setAvailableTo] = useState('17:00');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  if (!open) return null;

  const w = useCustom ? customW : ROOM_PRESETS[presetIdx].width;
  const h = useCustom ? customH : ROOM_PRESETS[presetIdx].height;

  const handleSubmit = async () => {
    if (!name.trim()) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      // Convert the selected room window into minutes so the backend can store and validate it consistently.
      const availableFromMinutes = parseTimeToMinutes(availableFrom);
      const availableToMinutes = parseTimeToMinutes(availableTo);

      if (availableFromMinutes === null || availableToMinutes === null) {
        setSubmitError('Please enter a valid room availability time range.');
        return;
      }

      // The closing time must be later than the opening time or the room would have an invalid booking window.
      if (availableToMinutes <= availableFromMinutes) {
        setSubmitError('Closing time must be later than opening time.');
        return;
      }

      // The parent component owns persistence; this modal only gathers and validates the room definition.
      await onCreate({
        name: name.trim(),
        width: w,
        height: h,
        shape,
        color,
        entranceSide,
        availableFromMinutes,
        availableToMinutes,
        isActive: true,
      });
      setName('');
      setShape('rectangle');
      setEntranceSide('bottom');
      setColor(ROOM_COLORS[0]);
      setPresetIdx(1);
      setUseCustom(false);
      setAvailableFrom(formatMinutesAsTime(540));
      setAvailableTo(formatMinutesAsTime(1020));
      onClose();
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : 'Room could not be saved. Check the server connection and try again.';
      setSubmitError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto z-10">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <Plus size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">Create Study Room</h2>
              <p className="text-xs text-muted-foreground">Configure dimensions, shape & theme</p>
            </div>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {submitError && (
            <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-300">
              {submitError}
            </div>
          )}

          {/* Room Name */}
          <div>
            <label className="text-sm font-semibold text-foreground mb-1.5 block">Room Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Library Hall A"
              className="w-full px-3 py-2.5 rounded-xl bg-muted border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50 placeholder:text-muted-foreground"
            />
          </div>

          {/* Room Size */}
          <div>
            <label className="text-sm font-semibold text-foreground mb-1.5 flex items-center gap-2">
              <Maximize2 size={14} /> Room Size
            </label>
            <div className="grid grid-cols-2 gap-2 mb-3">
              {ROOM_PRESETS.map((p, i) => (
                <button
                  key={i}
                  onClick={() => { setPresetIdx(i); setUseCustom(false); }}
                  className={cn(
                    "px-3 py-2 rounded-xl border text-xs font-medium transition-all",
                    !useCustom && presetIdx === i
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-muted text-muted-foreground hover:border-indigo-500/30"
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <button
              onClick={() => setUseCustom(true)}
              className={cn(
                "w-full px-3 py-2 rounded-xl border text-xs font-medium transition-all mb-2",
                useCustom ? "border-primary bg-primary/10 text-primary" : "border-border bg-muted text-muted-foreground"
              )}
            >
              Custom Size
            </button>
            {useCustom && (
              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="text-[10px] text-muted-foreground uppercase mb-1 block">Width (px)</label>
                  <input type="number" value={customW} onChange={(e) => setCustomW(Number(e.target.value))} min={200} max={1500}
                    className="w-full px-3 py-2 rounded-xl bg-muted border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
                </div>
                <div className="flex-1">
                  <label className="text-[10px] text-muted-foreground uppercase mb-1 block">Height (px)</label>
                  <input type="number" value={customH} onChange={(e) => setCustomH(Number(e.target.value))} min={200} max={1200}
                    className="w-full px-3 py-2 rounded-xl bg-muted border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50" />
                </div>
              </div>
            )}
          </div>

          {/* Room Shape */}
          <div>
            <label className="text-sm font-semibold text-foreground mb-1.5 block">Room Shape</label>
            <div className="grid grid-cols-4 gap-2">
              {shapes.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setShape(s.id)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 p-3 rounded-xl border transition-all",
                    shape === s.id
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-muted text-muted-foreground hover:border-indigo-500/30"
                  )}
                >
                  {s.icon}
                  <span className="text-[10px] font-medium">{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Room Color */}
          <div>
            <label className="text-sm font-semibold text-foreground mb-1.5 block">Theme Color</label>
            <div className="flex gap-2 flex-wrap">
              {ROOM_COLORS.map((c) => (
                <button
                  key={c}
                  onClick={() => setColor(c)}
                  className={cn(
                    "w-8 h-8 rounded-full transition-all border-2",
                    color === c ? "border-white scale-110 shadow-lg" : "border-transparent hover:scale-105"
                  )}
                  style={{ background: c }}
                />
              ))}
            </div>
          </div>

          {/* Entrance Side */}
          <div>
            <label className="text-sm font-semibold text-foreground mb-1.5 block">Entrance Position</label>
            <div className="grid grid-cols-4 gap-2">
              {entranceOptions.map((option) => (
                <button
                  key={option.id}
                  onClick={() => setEntranceSide(option.id)}
                  className={cn(
                    'px-3 py-2 rounded-xl border text-xs font-medium transition-all',
                    entranceSide === option.id
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border bg-muted text-muted-foreground hover:border-indigo-500/30'
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm font-semibold text-foreground mb-1.5 block">Room Available Time</label>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] text-muted-foreground uppercase mb-1 block">Open</label>
                <input
                  type="time"
                  value={availableFrom}
                  onChange={(event) => setAvailableFrom(event.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-muted border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </div>
              <div>
                <label className="text-[10px] text-muted-foreground uppercase mb-1 block">Close</label>
                <input
                  type="time"
                  value={availableTo}
                  onChange={(event) => setAvailableTo(event.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-muted border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/50"
                />
              </div>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Students can only book seats within this room time window.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 p-5 border-t border-border">
          <button onClick={onClose} className="px-4 py-2 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground transition-colors">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!name.trim() || isSubmitting}
            className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Saving...' : 'Create Room'}
          </button>
        </div>
      </div>
    </div>
  );
};
