import { useState, useCallback } from 'react';
import { BookOpen, Download, Save, Layers } from 'lucide-react';
import { RoomConfig, FurnitureItem } from './types';
import { RoomListSidebar } from './RoomListSidebar';
import { FurniturePanel } from './FurniturePanel';
import { RoomCanvas } from './RoomCanvas';
import { CreateRoomModal } from './CreateRoomModal';
import { DragItem } from './types';

const StudyAreaCreatorPage = () => {
  const [rooms, setRooms] = useState<RoomConfig[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [, setDragItem] = useState<DragItem | null>(null);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) || null;

  const createRoom = useCallback((config: Omit<RoomConfig, 'id' | 'furniture' | 'createdAt'>) => {
    const newRoom: RoomConfig = {
      ...config,
      id: `room-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      furniture: [],
      createdAt: new Date().toISOString(),
    };
    setRooms((prev) => [...prev, newRoom]);
    setActiveRoomId(newRoom.id);
  }, []);

  const deleteRoom = useCallback((id: string) => {
    setRooms((prev) => prev.filter((r) => r.id !== id));
    if (activeRoomId === id) {
      setActiveRoomId(null);
    }
  }, [activeRoomId]);

  const updateFurniture = useCallback((furniture: FurnitureItem[]) => {
    if (!activeRoomId) return;
    setRooms((prev) =>
      prev.map((r) => (r.id === activeRoomId ? { ...r, furniture } : r))
    );
  }, [activeRoomId]);

  const totalTables = rooms.reduce((s, r) => s + r.furniture.length, 0);
  const totalChairs = rooms.reduce((s, r) => s + r.furniture.reduce((cs, f) => {
    if (f.type === 'one-side-2chair') return cs + 2;
    if (f.type === 'double-side-2chair') return cs + 4;
    return cs + 6;
  }, 0), 0);
  const plugTables = rooms.reduce((s, r) => s + r.furniture.filter((f) => f.hasPlug).length, 0);

  return (
    <div className="flex flex-col h-[calc(100vh-120px)] -m-4 md:-m-6">
      {/* Top bar */}
      <div className="flex items-center justify-between px-5 py-3 bg-card border-b border-border flex-wrap gap-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <BookOpen size={20} className="text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold text-foreground">Study Area Creator</h1>
            <p className="text-[10px] text-muted-foreground">Design & manage study room layouts with furniture</p>
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-4 text-[10px]">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-muted rounded-lg">
              <Layers size={12} className="text-indigo-400" />
              <span className="text-muted-foreground">Rooms:</span>
              <span className="font-bold text-foreground">{rooms.length}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-muted rounded-lg">
              <span className="text-muted-foreground">Tables:</span>
              <span className="font-bold text-foreground">{totalTables}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-muted rounded-lg">
              <span className="text-muted-foreground">Chairs:</span>
              <span className="font-bold text-foreground">{totalChairs}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-muted rounded-lg">
              <span className="text-muted-foreground">⚡ Plugs:</span>
              <span className="font-bold text-amber-400">{plugTables}</span>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-2">
            <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium bg-muted text-muted-foreground hover:text-foreground transition-colors border border-border">
              <Download size={12} /> Export
            </button>
            <button className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-600 hover:to-green-700 transition-all shadow-lg shadow-emerald-500/20">
              <Save size={12} /> Save All
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Left: Room List */}
        <RoomListSidebar
          rooms={rooms}
          activeRoomId={activeRoomId}
          onSelectRoom={setActiveRoomId}
          onDeleteRoom={deleteRoom}
          onCreateRoom={() => setShowCreateModal(true)}
        />

        {/* Center: Canvas */}
        {activeRoom ? (
          <RoomCanvas room={activeRoom} onUpdateFurniture={updateFurniture} />
        ) : (
          <div className="flex-1 flex items-center justify-center bg-[#0c0c1a]">
            <div className="text-center px-8">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-600/20 border border-indigo-500/20 flex items-center justify-center mx-auto mb-4">
                <BookOpen size={32} className="text-indigo-400" />
              </div>
              <h3 className="text-sm font-bold text-foreground mb-1">Select or Create a Room</h3>
              <p className="text-[10px] text-muted-foreground max-w-xs leading-relaxed">
                Choose a room from the left panel or create a new one to start designing the study area layout.
              </p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="mt-4 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg shadow-indigo-500/20"
              >
                Create First Room
              </button>
            </div>
          </div>
        )}

        {/* Right: Furniture Panel */}
        {activeRoom && (
          <div className="w-64 flex-shrink-0 bg-card border-l border-border overflow-y-auto p-4">
            <FurniturePanel onDragStart={(item) => setDragItem(item)} />
          </div>
        )}
      </div>

      {/* Create Room Modal */}
      <CreateRoomModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={createRoom}
      />
    </div>
  );
};

export default StudyAreaCreatorPage;
