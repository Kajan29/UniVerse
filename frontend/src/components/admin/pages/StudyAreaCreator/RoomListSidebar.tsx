import { Plus, Trash2, Edit3, LayoutGrid, ChevronRight } from 'lucide-react';
import { cn } from '../../../../utils/cn';
import { RoomConfig, getRoomMetrics } from './types';

interface RoomListSidebarProps {
  rooms: RoomConfig[];
  activeRoomId: string | null;
  onSelectRoom: (id: string) => void;
  onDeleteRoom: (id: string) => void;
  onCreateRoom: () => void;
}

export const RoomListSidebar = ({
  rooms,
  activeRoomId,
  onSelectRoom,
  onDeleteRoom,
  onCreateRoom,
}: RoomListSidebarProps) => {
  return (
    <div className="w-64 flex-shrink-0 bg-card border-r border-border flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <LayoutGrid size={16} className="text-indigo-400" />
            <h3 className="text-sm font-bold text-foreground">Study Rooms</h3>
          </div>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 font-semibold">
            {rooms.length}
          </span>
        </div>
        <button
          onClick={onCreateRoom}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 transition-all shadow-lg shadow-indigo-500/20"
        >
          <Plus size={14} /> Create New Room
        </button>
      </div>

      {/* Room List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {rooms.length === 0 && (
          <div className="text-center py-12 px-4">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-3">
              <LayoutGrid size={24} className="text-muted-foreground" />
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              No rooms yet. Click <strong>Create New Room</strong> to get started.
            </p>
          </div>
        )}

        {rooms.map((room) => {
          const isActive = activeRoomId === room.id;
          const metrics = getRoomMetrics(room.furniture);
          return (
            <div
              key={room.id}
              onClick={() => onSelectRoom(room.id)}
              className={cn(
                "group flex items-center gap-3 px-3 py-3 rounded-xl cursor-pointer transition-all",
                isActive
                  ? "bg-indigo-500/10 border border-indigo-500/30"
                  : "hover:bg-muted/50 border border-transparent"
              )}
            >
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-white text-[10px] font-bold"
                style={{ background: room.color }}
              >
                {room.name.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className={cn("text-xs font-semibold truncate", isActive ? "text-indigo-300" : "text-foreground")}>
                  {room.name}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {metrics.tables} tables · {metrics.chairs} chairs · {room.width / 100}×{room.height / 100}m
                </p>
                <p className="text-[10px] text-muted-foreground/80 mt-0.5">
                  {metrics.plugTables} plug tables · Updated {new Date(room.updatedAt).toLocaleDateString()}
                </p>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={(e) => { e.stopPropagation(); onDeleteRoom(room.id); }}
                  className="w-6 h-6 rounded-md flex items-center justify-center text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 size={12} />
                </button>
                <ChevronRight size={12} className={cn("text-muted-foreground", isActive && "text-indigo-400")} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
