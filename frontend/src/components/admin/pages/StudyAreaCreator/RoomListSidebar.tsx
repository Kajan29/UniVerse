import { Plus, Trash2, LayoutGrid, ChevronRight, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '../../../../utils/cn';
import { RoomConfig, getRoomMetrics } from './types';

interface RoomListSidebarProps {
  rooms: RoomConfig[];
  activeRoomId: string | null;
  onSelectRoom: (id: string) => void;
  onDeleteRoom: (id: string) => void;
  onCreateRoom: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}

export const RoomListSidebar = ({
  rooms,
  activeRoomId,
  onSelectRoom,
  onDeleteRoom,
  onCreateRoom,
  collapsed,
  onToggleCollapse,
}: RoomListSidebarProps) => {
  return (
    <div className={cn(
      'flex-shrink-0 bg-card border-r border-border flex flex-col h-full transition-all duration-200',
      collapsed ? 'w-20' : 'w-64'
    )}>
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className={cn('flex items-center justify-between', !collapsed && 'mb-3')}>
          <div className="flex items-center gap-2">
            <LayoutGrid size={16} className="text-indigo-400" />
            {!collapsed && <h3 className="text-sm font-bold text-foreground">Study Rooms</h3>}
          </div>
          <div className="flex items-center gap-1">
            {!collapsed && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 font-semibold">
                {rooms.length}
              </span>
            )}
            <button
              onClick={onToggleCollapse}
              className="w-7 h-7 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors"
              title={collapsed ? 'Expand rooms panel' : 'Collapse rooms panel'}
            >
              {collapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
            </button>
          </div>
        </div>
        <button
          onClick={onCreateRoom}
          className={cn(
            'w-full flex items-center justify-center px-3 py-2.5 rounded-xl text-xs font-semibold text-white gradient-warning hover:opacity-90 transition-opacity shadow-md',
            collapsed ? 'mt-3 gap-0' : 'gap-2'
          )}
          title="Create New Room"
        >
          <Plus size={14} /> {!collapsed && 'Create New Room'}
        </button>
      </div>

      {/* Room List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {rooms.length === 0 && (
          <div className="text-center py-12 px-4">
            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-3">
              <LayoutGrid size={24} className="text-muted-foreground" />
            </div>
            {!collapsed && <p className="text-xs text-muted-foreground leading-relaxed">
              No rooms yet. Click <strong>Create New Room</strong> to get started.
            </p>}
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
                collapsed && 'justify-center px-2',
                isActive
                  ? "bg-primary/10 border border-primary/30"
                  : "hover:bg-muted/50 border border-transparent"
              )}
              title={room.name}
            >
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-white text-[10px] font-bold"
                style={{ background: room.color }}
              >
                {room.name.charAt(0).toUpperCase()}
              </div>
              {!collapsed && <div className="flex-1 min-w-0">
                <p className={cn("text-xs font-semibold truncate", isActive ? "text-primary" : "text-foreground")}>
                  {room.name}
                </p>
                <p className="text-[10px] text-muted-foreground">
                  {metrics.tables} tables · {metrics.chairs} chairs · {room.width / 100}×{room.height / 100}m
                </p>
                <p className="text-[10px] text-muted-foreground/80 mt-0.5">
                  {metrics.plugTables} plug tables · Updated {new Date(room.updatedAt).toLocaleDateString()}
                </p>
              </div>}
              {!collapsed && <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={(e) => { e.stopPropagation(); onDeleteRoom(room.id); }}
                  className="w-6 h-6 rounded-md flex items-center justify-center text-red-500 hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 size={12} />
                </button>
                <ChevronRight size={12} className={cn("text-muted-foreground", isActive && "text-primary")} />
              </div>}
            </div>
          );
        })}
      </div>
    </div>
  );
};
