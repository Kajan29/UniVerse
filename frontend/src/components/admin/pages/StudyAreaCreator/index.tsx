import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, BookOpen, Download, Loader2, Plus, Save } from 'lucide-react';
import { CreateRoomModal } from './CreateRoomModal';
import { FurniturePanel } from './FurniturePanel';
import { RoomCanvas } from './RoomCanvas';
import { RoomListSidebar } from './RoomListSidebar';
import { DragItem, FurnitureItem, RoomConfig, getRoomMetrics } from './types';
import studyRoomService from '../../../../services/studyRoomService';

type SaveTone = 'idle' | 'saving' | 'saved' | 'error';

const StudyAreaCreatorPage = () => {
  const [rooms, setRooms] = useState<RoomConfig[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [saveTone, setSaveTone] = useState<SaveTone>('idle');
  const [saveMessage, setSaveMessage] = useState('Room designs sync to the database automatically.');
  const [, setDragItem] = useState<DragItem | null>(null);

  const saveTimersRef = useRef<Record<string, number>>({});
  const dirtyRoomIdsRef = useRef<Set<string>>(new Set());
  const activeRoom = rooms.find((room) => room.id === activeRoomId) ?? null;

  const totalMetrics = useMemo(
    () => rooms.reduce((totals, room) => {
      const metrics = getRoomMetrics(room.furniture);
      return {
        tables: totals.tables + metrics.tables,
        chairs: totals.chairs + metrics.chairs,
        plugTables: totals.plugTables + metrics.plugTables,
      };
    }, { tables: 0, chairs: 0, plugTables: 0 }),
    [rooms]
  );

  const activeMetrics = useMemo(
    () => (activeRoom ? getRoomMetrics(activeRoom.furniture) : null),
    [activeRoom]
  );

  useEffect(() => {
    const loadRooms = async () => {
      setIsLoading(true);
      setPageError(null);

      try {
        const storedRooms = await studyRoomService.getRooms();
        setRooms(storedRooms);
        setActiveRoomId((currentId) => currentId ?? storedRooms[0]?.id ?? null);
      } catch {
        setPageError('Study rooms could not be loaded from the server.');
      } finally {
        setIsLoading(false);
      }
    };

    void loadRooms();

    return () => {
      Object.values(saveTimersRef.current).forEach((timerId) => window.clearTimeout(timerId));
    };
  }, []);

  const persistRoom = useCallback(async (room: RoomConfig, successMessage = 'Room changes saved.') => {
    const savedRoom = await studyRoomService.updateRoom(room);
    dirtyRoomIdsRef.current.delete(savedRoom.id);
    setRooms((prev) => prev.map((item) => (item.id === savedRoom.id ? savedRoom : item)));
    setSaveTone('saved');
    setSaveMessage(successMessage);
    return savedRoom;
  }, []);

  const queueRoomSave = useCallback((room: RoomConfig) => {
    dirtyRoomIdsRef.current.add(room.id);
    if (saveTimersRef.current[room.id]) {
      window.clearTimeout(saveTimersRef.current[room.id]);
    }

    setSaveTone('saving');
    setSaveMessage(`Saving layout changes for ${room.name}...`);

    saveTimersRef.current[room.id] = window.setTimeout(() => {
      delete saveTimersRef.current[room.id];
      void persistRoom(room, `${room.name} layout saved.`).catch(() => {
        setSaveTone('error');
        setSaveMessage(`Could not save ${room.name}. Use Save Changes to retry.`);
      });
    }, 800);
  }, [persistRoom]);

  const createRoom = useCallback(async (config: Omit<RoomConfig, 'id' | 'furniture' | 'createdAt' | 'updatedAt'>) => {
    setSaveTone('saving');
    setSaveMessage(`Creating ${config.name}...`);

    const newRoom = await studyRoomService.createRoom({
      ...config,
      furniture: [],
    });

    setRooms((prev) => [newRoom, ...prev]);
    setActiveRoomId(newRoom.id);
    setSaveTone('saved');
    setSaveMessage(`${newRoom.name} created and saved to the database.`);
  }, []);

  const deleteRoom = useCallback(async (id: string) => {
    const roomToDelete = rooms.find((room) => room.id === id);
    if (!roomToDelete) return;

    try {
      await studyRoomService.deleteRoom(id);
      if (saveTimersRef.current[id]) {
        window.clearTimeout(saveTimersRef.current[id]);
        delete saveTimersRef.current[id];
      }

      dirtyRoomIdsRef.current.delete(id);
      setRooms((prev) => {
        const remainingRooms = prev.filter((room) => room.id !== id);
        if (activeRoomId === id) {
          setActiveRoomId(remainingRooms[0]?.id ?? null);
        }

        return remainingRooms;
      });
      setSaveTone('saved');
      setSaveMessage(`${roomToDelete.name} deleted.`);
    } catch {
      setSaveTone('error');
      setSaveMessage(`Could not delete ${roomToDelete.name}.`);
    }
  }, [activeRoomId, rooms]);

  const updateFurniture = useCallback((furniture: FurnitureItem[]) => {
    if (!activeRoomId) return;

    let updatedRoom: RoomConfig | null = null;

    setRooms((prev) => prev.map((room) => {
      if (room.id !== activeRoomId) {
        return room;
      }

      updatedRoom = {
        ...room,
        furniture,
        updatedAt: new Date().toISOString(),
      };

      return updatedRoom;
    }));

    if (updatedRoom) {
      queueRoomSave(updatedRoom);
    }
  }, [activeRoomId, queueRoomSave]);

  const handleSaveAll = useCallback(async () => {
    const dirtyRoomIds = Array.from(dirtyRoomIdsRef.current);
    if (dirtyRoomIds.length === 0) {
      setSaveTone('saved');
      setSaveMessage('All room changes are already saved.');
      return;
    }

    setSaveTone('saving');
    setSaveMessage('Saving all room changes...');

    try {
      for (const roomId of dirtyRoomIds) {
        if (saveTimersRef.current[roomId]) {
          window.clearTimeout(saveTimersRef.current[roomId]);
          delete saveTimersRef.current[roomId];
        }

        const room = rooms.find((item) => item.id === roomId);
        if (room) {
          await persistRoom(room, 'All room changes saved.');
        }
      }
    } catch {
      setSaveTone('error');
      setSaveMessage('Some room changes could not be saved.');
    }
  }, [persistRoom, rooms]);

  const handleExportActiveRoom = useCallback(() => {
    if (!activeRoom) return;

    const blob = new Blob([JSON.stringify(activeRoom, null, 2)], { type: 'application/json' });
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${activeRoom.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-layout.json`;
    anchor.click();
    window.URL.revokeObjectURL(url);
  }, [activeRoom]);

  const saveToneClasses: Record<SaveTone, string> = {
    idle: 'border-border bg-muted/70 text-muted-foreground',
    saving: 'border-amber-500/30 bg-amber-500/10 text-amber-200',
    saved: 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200',
    error: 'border-red-500/30 bg-red-500/10 text-red-200',
  };

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-120px)] items-center justify-center rounded-[28px] border border-border bg-card/70">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Loader2 size={18} className="animate-spin" />
          Loading saved study rooms...
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] -m-4 gap-4 bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,0.15),transparent_28%),linear-gradient(180deg,rgba(15,23,42,0.6),rgba(2,6,23,0.95))] p-4 md:-m-6 md:p-6">
      <div className="rounded-[28px] border border-white/10 bg-slate-950/70 shadow-[0_24px_80px_rgba(2,6,23,0.55)] backdrop-blur">
        <div className="flex items-start justify-between px-5 py-5 flex-wrap gap-4">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 via-blue-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-indigo-500/25">
              <BookOpen size={22} className="text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Study Area Creator</h1>
              <p className="mt-1 max-w-2xl text-xs text-slate-300 leading-relaxed">
                Build study room layouts with the correct chair-and-table combinations, then keep every design saved in the database for admins to revisit and refine.
              </p>
              <div className={`mt-3 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] ${saveToneClasses[saveTone]}`}>
                {saveTone === 'saving' ? <Loader2 size={12} className="animate-spin" /> : saveTone === 'error' ? <AlertCircle size={12} /> : <Save size={12} />}
                {saveMessage}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleExportActiveRoom}
              disabled={!activeRoom}
              className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download size={13} /> Export Active
            </button>
            <button
              onClick={handleSaveAll}
              className="flex items-center gap-1.5 rounded-xl border border-emerald-500/20 bg-emerald-500/15 px-3 py-2 text-xs font-semibold text-emerald-100 transition-colors hover:bg-emerald-500/20"
            >
              <Save size={13} /> Save Changes
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-3 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-500/20 transition-all hover:from-indigo-400 hover:to-cyan-400"
            >
              <Plus size={13} /> New Room
            </button>
          </div>
        </div>

        <div className="grid gap-3 border-t border-white/10 px-5 py-4 md:grid-cols-4">
          <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Rooms</p>
            <p className="mt-2 text-2xl font-bold text-white">{rooms.length}</p>
          </div>
          <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Tables</p>
            <p className="mt-2 text-2xl font-bold text-white">{totalMetrics.tables}</p>
          </div>
          <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Chairs</p>
            <p className="mt-2 text-2xl font-bold text-white">{totalMetrics.chairs}</p>
          </div>
          <div className="rounded-2xl border border-white/8 bg-white/5 p-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Plug Tables</p>
            <p className="mt-2 text-2xl font-bold text-white">{totalMetrics.plugTables}</p>
          </div>
        </div>
      </div>

      {pageError && (
        <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
          {pageError}
        </div>
      )}

      {activeRoom && activeMetrics && (
        <div className="grid gap-3 md:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-slate-100 shadow-[0_16px_40px_rgba(15,23,42,0.28)]">
            <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Active Room</p>
            <p className="mt-2 text-lg font-semibold">{activeRoom.name}</p>
            <p className="mt-1 text-xs text-slate-400">{activeRoom.width / 100}m × {activeRoom.height / 100}m · {activeRoom.shape}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-slate-100 shadow-[0_16px_40px_rgba(15,23,42,0.28)]">
            <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Current Tables</p>
            <p className="mt-2 text-lg font-semibold">{activeMetrics.tables}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-slate-100 shadow-[0_16px_40px_rgba(15,23,42,0.28)]">
            <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Current Chairs</p>
            <p className="mt-2 text-lg font-semibold">{activeMetrics.chairs}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4 text-slate-100 shadow-[0_16px_40px_rgba(15,23,42,0.28)]">
            <p className="text-[11px] uppercase tracking-[0.18em] text-slate-400">Last Saved</p>
            <p className="mt-2 text-lg font-semibold">{new Date(activeRoom.updatedAt).toLocaleString()}</p>
          </div>
        </div>
      )}

      <div className="flex flex-1 min-h-0 overflow-hidden rounded-[28px] border border-white/10 bg-slate-950/75 shadow-[0_24px_80px_rgba(2,6,23,0.5)] backdrop-blur">
        <RoomListSidebar
          rooms={rooms}
          activeRoomId={activeRoomId}
          onSelectRoom={setActiveRoomId}
          onDeleteRoom={(roomId) => {
            void deleteRoom(roomId);
          }}
          onCreateRoom={() => setShowCreateModal(true)}
        />

        {activeRoom ? (
          <RoomCanvas room={activeRoom} onUpdateFurniture={updateFurniture} />
        ) : (
          <div className="flex-1 flex items-center justify-center bg-[linear-gradient(180deg,rgba(15,23,42,0.92),rgba(2,6,23,0.98))]">
            <div className="text-center px-8">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 border border-indigo-400/20 flex items-center justify-center mx-auto mb-4 shadow-[0_24px_64px_rgba(59,130,246,0.15)]">
                <BookOpen size={32} className="text-indigo-300" />
              </div>
              <h3 className="text-base font-bold text-white mb-1">Create your first persisted study room</h3>
              <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
                Room dimensions, colors, chair choices, table types, and plug-enabled desks will all be saved in the database.
              </p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="mt-4 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-400 hover:to-cyan-400 transition-all shadow-lg shadow-indigo-500/20"
              >
                Create First Room
              </button>
            </div>
          </div>
        )}

        {activeRoom && (
          <div className="w-72 flex-shrink-0 border-l border-white/10 bg-slate-900/70 overflow-y-auto p-4">
            <FurniturePanel onDragStart={(item) => setDragItem(item)} />
          </div>
        )}
      </div>

      <CreateRoomModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={createRoom}
      />
    </div>
  );
};

export default StudyAreaCreatorPage;
