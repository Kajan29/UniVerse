import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, BookOpen, Download, Loader2, PanelRightClose, PanelRightOpen, Plus, Save, Sparkles } from 'lucide-react';
import { CreateRoomModal } from './CreateRoomModal';
import { FurniturePanel } from './FurniturePanel';
import { RoomCanvas } from './RoomCanvas';
import { RoomListSidebar } from './RoomListSidebar';
import { DragItem, FurnitureItem, RoomConfig, RoomDesignTemplate, getRoomMetrics } from './types';
import studyRoomService from '../../../../services/studyRoomService';
import { cn } from '../../../../utils/cn';

type SaveTone = 'idle' | 'saving' | 'saved' | 'error';

const StudyAreaCreatorPage = () => {
  const [rooms, setRooms] = useState<RoomConfig[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [saveTone, setSaveTone] = useState<SaveTone>('idle');
  const [saveMessage, setSaveMessage] = useState('Room designs sync to the database automatically.');
  const [isRoomSidebarCollapsed, setIsRoomSidebarCollapsed] = useState(false);
  const [isFurniturePanelCollapsed, setIsFurniturePanelCollapsed] = useState(false);
  const [isGeneratingTemplates, setIsGeneratingTemplates] = useState(false);
  const [templates, setTemplates] = useState<RoomDesignTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [templateMessage, setTemplateMessage] = useState('');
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
    setTemplates([]);
    setSelectedTemplateId('');
    setTemplateMessage('');
  }, [activeRoomId]);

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

  useEffect(() => {
    if (window.innerWidth < 1400) {
      setIsRoomSidebarCollapsed(true);
    }
    if (window.innerWidth < 1600) {
      setIsFurniturePanelCollapsed(true);
    }

    const onResize = () => {
      if (window.innerWidth < 1200) {
        setIsRoomSidebarCollapsed(true);
        setIsFurniturePanelCollapsed(true);
      }
    };

    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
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
      void persistRoom(room, `${room.name} layout saved.`).catch((error) => {
        const message = error instanceof Error ? error.message : `Could not save ${room.name}.`;
        setSaveTone('error');
        setSaveMessage(message);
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
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Some room changes could not be saved.';
      setSaveTone('error');
      setSaveMessage(message);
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

  const generateTemplates = useCallback(async () => {
    if (!activeRoom) {
      return;
    }

    setIsGeneratingTemplates(true);
    setTemplateMessage('Generating layout templates...');

    try {
      const response = await studyRoomService.generateTemplates(activeRoom.id, 3);
      const templateList = response.templates as RoomDesignTemplate[];
      setTemplates(templateList);
      setSelectedTemplateId(templateList[0]?.templateId ?? '');
      setTemplateMessage(response.message || `Generated ${templateList.length} templates.`);
    } catch (error) {
      setTemplateMessage(error instanceof Error ? error.message : 'Failed to generate templates.');
    } finally {
      setIsGeneratingTemplates(false);
    }
  }, [activeRoom]);

  const applyTemplate = useCallback(() => {
    if (!selectedTemplateId) {
      return;
    }

    const template = templates.find((item) => item.templateId === selectedTemplateId);
    if (!template) {
      return;
    }

    const timestamp = Date.now();
    const mappedFurniture = template.furniture.map((item, index) => ({
      ...item,
      id: `tpl-${timestamp}-${index + 1}`,
      tableNumber: index + 1,
      label: item.label || `Table ${index + 1}`,
    }));

    updateFurniture(mappedFurniture);
    setSaveTone('saving');
    setSaveMessage(`Applying template: ${template.name}`);
  }, [selectedTemplateId, templates, updateFurniture]);

  const saveToneClasses: Record<SaveTone, string> = {
    idle: 'border-border bg-muted/70 text-muted-foreground',
    saving: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    saved: 'border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-300',
    error: 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300',
  };

  if (isLoading) {
    return (
      <div className="flex h-[calc(100vh-120px)] items-center justify-center rounded-2xl border border-border bg-card shadow-card">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Loader2 size={18} className="animate-spin" />
          Loading saved study rooms...
        </div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-120px)] min-h-0 flex flex-col gap-4 overflow-y-auto pr-1">
      <div className="rounded-2xl border border-border bg-card shadow-card">
        <div className="flex items-start justify-between px-5 py-5 flex-wrap gap-4 border-b border-border">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center text-white shadow-md">
              <BookOpen size={22} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Study Area Creator</h1>
              <p className="mt-1 max-w-2xl text-sm text-muted-foreground leading-relaxed">
                Build study room layouts with the correct chair-and-table combinations, then keep every design saved in the database for admins to revisit and refine.
              </p>
              <div className={`mt-3 inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium ${saveToneClasses[saveTone]}`}>
                {saveTone === 'saving' ? <Loader2 size={12} className="animate-spin" /> : saveTone === 'error' ? <AlertCircle size={12} /> : <Save size={12} />}
                {saveMessage}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={handleExportActiveRoom}
              disabled={!activeRoom}
              className="flex items-center gap-1.5 rounded-xl border border-border bg-muted px-3 py-2 text-xs font-medium text-foreground transition-colors hover:bg-muted/80 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Download size={13} /> Export Active
            </button>
            <button
              onClick={handleSaveAll}
              className="flex items-center gap-1.5 rounded-xl border border-green-500/20 bg-green-500/10 px-3 py-2 text-xs font-semibold text-green-700 dark:text-green-300 transition-colors hover:bg-green-500/15"
            >
              <Save size={13} /> Save Changes
            </button>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-1.5 rounded-xl gradient-warning px-3 py-2 text-xs font-semibold text-white shadow-md transition-opacity hover:opacity-90"
            >
              <Plus size={13} /> New Room
            </button>
          </div>
        </div>

        <div className="grid gap-3 px-5 py-4 md:grid-cols-4">
          <div className="rounded-xl p-4 border border-border bg-card">
            <p className="text-xs text-muted-foreground">Rooms</p>
            <p className="mt-1 text-2xl font-bold text-primary">{rooms.length}</p>
          </div>
          <div className="rounded-xl p-4 border border-border bg-card">
            <p className="text-xs text-muted-foreground">Tables</p>
            <p className="mt-1 text-2xl font-bold text-blue-500">{totalMetrics.tables}</p>
          </div>
          <div className="rounded-xl p-4 border border-border bg-card">
            <p className="text-xs text-muted-foreground">Chairs</p>
            <p className="mt-1 text-2xl font-bold text-green-500">{totalMetrics.chairs}</p>
          </div>
          <div className="rounded-xl p-4 border border-border bg-card">
            <p className="text-xs text-muted-foreground">Plug Tables</p>
            <p className="mt-1 text-2xl font-bold text-yellow-500">{totalMetrics.plugTables}</p>
          </div>
        </div>
      </div>

      {pageError && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-700 dark:text-red-300">
          {pageError}
        </div>
      )}

      {activeRoom && activeMetrics && (
        <div className="hidden xl:grid gap-3 md:grid-cols-4">
          <div className="rounded-xl p-4 border border-border bg-card shadow-card">
            <p className="text-xs text-muted-foreground">Active Room</p>
            <p className="mt-1 text-base font-semibold text-foreground">{activeRoom.name}</p>
            <p className="mt-1 text-xs text-muted-foreground">{activeRoom.width / 100}m × {activeRoom.height / 100}m · {activeRoom.shape}</p>
            <p className="mt-1 text-xs text-muted-foreground">Entrance: {activeRoom.entranceSide}</p>
          </div>
          <div className="rounded-xl p-4 border border-border bg-card shadow-card">
            <p className="text-xs text-muted-foreground">Current Tables</p>
            <p className="mt-1 text-xl font-bold text-blue-500">{activeMetrics.tables}</p>
          </div>
          <div className="rounded-xl p-4 border border-border bg-card shadow-card">
            <p className="text-xs text-muted-foreground">Current Chairs</p>
            <p className="mt-1 text-xl font-bold text-green-500">{activeMetrics.chairs}</p>
          </div>
          <div className="rounded-xl p-4 border border-border bg-card shadow-card">
            <p className="text-xs text-muted-foreground">Last Saved</p>
            <p className="mt-1 text-sm font-semibold text-foreground">{new Date(activeRoom.updatedAt).toLocaleString()}</p>
          </div>
        </div>
      )}

      <div className="flex flex-1 min-h-[560px] overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        <RoomListSidebar
          rooms={rooms}
          activeRoomId={activeRoomId}
          onSelectRoom={setActiveRoomId}
          onDeleteRoom={(roomId) => {
            void deleteRoom(roomId);
          }}
          onCreateRoom={() => setShowCreateModal(true)}
          collapsed={isRoomSidebarCollapsed}
          onToggleCollapse={() => setIsRoomSidebarCollapsed((current) => !current)}
        />

        {activeRoom ? (
          <div className="flex min-w-0 flex-1 flex-col border-r border-border">
            <div className="border-b border-border bg-gradient-to-r from-primary/5 via-card to-emerald-500/5 px-4 py-4">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
                    <Sparkles size={12} />
                    AI Arrangement
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-foreground">Generate layout options for {activeRoom.name}</h3>
                  <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                    Create room-specific arrangement ideas from the furniture already placed in this editor, then preview and apply the best option directly to the current room.
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => void generateTemplates()}
                    disabled={!activeRoom || isGeneratingTemplates}
                    className="flex h-10 items-center gap-2 rounded-xl border border-primary/20 bg-primary/10 px-4 text-xs font-semibold text-primary transition-colors hover:bg-primary/15 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isGeneratingTemplates ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                    Generate AI Arrangements
                  </button>
                </div>
              </div>

              <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto]">
                <div className="rounded-xl border border-border/80 bg-card/80 px-4 py-3 text-xs text-muted-foreground">
                  {activeRoom.furniture.length === 0
                    ? 'Add some furniture into this room first. AI arrangements use the current room inventory and dimensions.'
                    : templateMessage || 'Generate AI arrangements to compare multiple room layouts for this editor.'}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedTemplateId}
                    onChange={(event) => setSelectedTemplateId(event.target.value)}
                    disabled={templates.length === 0}
                    className="h-10 min-w-[250px] rounded-xl border border-border bg-card px-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {templates.length === 0 ? (
                      <option value="">No arrangements generated yet</option>
                    ) : (
                      templates.map((template) => (
                        <option key={template.templateId} value={template.templateId}>
                          {template.name} ({Math.round(template.spaceUsageRatio * 100)}% space)
                        </option>
                      ))
                    )}
                  </select>
                  <button
                    onClick={applyTemplate}
                    disabled={!selectedTemplateId}
                    className="h-10 rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-500/15 disabled:cursor-not-allowed disabled:opacity-40 dark:text-emerald-300"
                  >
                    Apply To This Room
                  </button>
                </div>
              </div>

              {templates.length > 0 && (
                <div className="mt-4 grid gap-3 xl:grid-cols-3">
                  {templates.map((template) => {
                    const isSelected = template.templateId === selectedTemplateId;
                    return (
                      <button
                        key={template.templateId}
                        type="button"
                        onClick={() => setSelectedTemplateId(template.templateId)}
                        className={cn(
                          'rounded-xl border px-4 py-3 text-left transition-all',
                          isSelected
                            ? 'border-primary/40 bg-primary/10 shadow-sm'
                            : 'border-border bg-card/80 hover:border-primary/20 hover:bg-primary/5'
                        )}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-foreground">{template.name}</p>
                            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{template.description}</p>
                          </div>
                          <span className="rounded-full border border-border bg-background px-2 py-1 text-[10px] font-semibold text-muted-foreground">
                            {Math.round(template.spaceUsageRatio * 100)}% used
                          </span>
                        </div>
                        <div className="mt-3 flex items-center gap-3 text-[11px] text-muted-foreground">
                          <span>{template.furniture.length} tables</span>
                          <span>{getRoomMetrics(template.furniture).chairs} chairs</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <RoomCanvas room={activeRoom} onUpdateFurniture={updateFurniture} />
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-muted/30">
            <div className="text-center px-8">
              <div className="w-20 h-20 rounded-3xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-4">
                <BookOpen size={32} className="text-primary" />
              </div>
              <h3 className="text-base font-bold text-foreground mb-1">Create your first persisted study room</h3>
              <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
                Room dimensions, colors, chair choices, table types, and plug-enabled desks will all be saved in the database.
              </p>
              <button
                onClick={() => setShowCreateModal(true)}
                className="mt-4 px-5 py-2.5 rounded-xl text-xs font-semibold text-white gradient-warning hover:opacity-90 transition-opacity shadow-md"
              >
                Create First Room
              </button>
            </div>
          </div>
        )}

        {activeRoom && (
          <div className={cn(
            'flex-shrink-0 border-l border-border bg-card overflow-hidden transition-all duration-200',
            isFurniturePanelCollapsed ? 'w-16' : 'w-72'
          )}>
            <div className="h-full flex flex-col">
              <div className="h-12 px-2 border-b border-border flex items-center justify-between">
                {!isFurniturePanelCollapsed && <p className="text-xs font-semibold text-foreground px-2">Furniture</p>}
                <button
                  onClick={() => setIsFurniturePanelCollapsed((current) => !current)}
                  className="w-8 h-8 rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground hover:text-foreground flex items-center justify-center transition-colors"
                  title={isFurniturePanelCollapsed ? 'Expand furniture panel' : 'Collapse furniture panel'}
                >
                  {isFurniturePanelCollapsed ? <PanelRightOpen size={14} /> : <PanelRightClose size={14} />}
                </button>
              </div>

              {isFurniturePanelCollapsed ? (
                <div className="flex-1 flex items-start justify-center pt-4">
                  <button
                    onClick={() => setIsFurniturePanelCollapsed(false)}
                    className="w-10 h-10 rounded-xl border border-border bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors"
                    title="Open furniture library"
                  >
                    <PanelRightOpen size={14} className="mx-auto" />
                  </button>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto p-4">
                  <FurniturePanel onDragStart={(item) => setDragItem(item)} />
                </div>
              )}
            </div>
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
