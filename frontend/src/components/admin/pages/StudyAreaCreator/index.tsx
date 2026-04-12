import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, BookOpen, Clock3, Download, Loader2, PanelRightClose, PanelRightOpen, Plus, Save, Sparkles } from 'lucide-react';
import { Skeleton } from '../../../ui/skeleton';
import { CreateRoomModal } from './CreateRoomModal';
import { FurniturePanel } from './FurniturePanel';
import { RoomCanvas } from './RoomCanvas';
import { RoomListSidebar } from './RoomListSidebar';
import { DragItem, EntranceSide, FurnitureItem, RoomConfig, RoomDesignTemplate, getRoomMetrics, countOverlaps, checkFurnitureCapacity } from './types';
import studyRoomService from '../../../../services/studyRoomService';
import { cn } from '../../../../utils/cn';

type SaveTone = 'idle' | 'saving' | 'saved' | 'error';

type ClockDraft = {
  hour: string;
  minute: string;
  period: 'AM' | 'PM';
};

type AvailabilityDraft = {
  from: ClockDraft;
  to: ClockDraft;
};

type InventorySelectionDraft = {
  useSelectedInventory: boolean;
  oneSide2ChairCount: number;
  doubleSide2ChairCount: number;
  doubleSide3ChairCount: number;
};

const HOUR_OPTIONS = Array.from({ length: 12 }, (_, index) => String(index + 1));
const MINUTE_OPTIONS = ['00', '15', '30', '45'];
const MAX_SELECTABLE_MINUTES = (23 * 60) + 45;
const DEFAULT_TEMPLATE_COUNT = 5;
const MIN_AREA_PER_TABLE = 4000;
const MAX_FURNITURE_AREA_RATIO = 0.50;

const TABLE_AREA_BY_TYPE = {
  oneSide2ChairCount: 90 * 60,
  doubleSide2ChairCount: 90 * 80,
  doubleSide3ChairCount: 120 * 80,
} as const;

const countInventoryByType = (furniture: FurnitureItem[]): Omit<InventorySelectionDraft, 'useSelectedInventory'> => ({
  oneSide2ChairCount: furniture.filter((item) => item.type === 'one-side-2chair').length,
  doubleSide2ChairCount: furniture.filter((item) => item.type === 'double-side-2chair').length,
  doubleSide3ChairCount: furniture.filter((item) => item.type === 'double-side-3chair').length,
});

const estimateSelectedFurnitureArea = (selection: InventorySelectionDraft): number => {
  return (selection.oneSide2ChairCount * TABLE_AREA_BY_TYPE.oneSide2ChairCount)
    + (selection.doubleSide2ChairCount * TABLE_AREA_BY_TYPE.doubleSide2ChairCount)
    + (selection.doubleSide3ChairCount * TABLE_AREA_BY_TYPE.doubleSide3ChairCount);
};

const sanitizeAvailabilityMinutes = (fromRaw: number, toRaw: number): { from: number; to: number } => {
  const fromParsed = Number.isFinite(fromRaw) ? fromRaw : 540;
  const toParsed = Number.isFinite(toRaw) ? toRaw : 1020;

  const from = Math.max(0, Math.min(1439, Math.floor(fromParsed)));
  const to = Math.max(1, Math.min(1440, Math.floor(toParsed)));

  if (to <= from) {
    return { from: 540, to: 1020 };
  }

  return { from, to };
};

const formatMinutesAsTime = (minutes: number): string => {
  const safeMinutes = Math.max(0, Math.min(1439, Number.isFinite(minutes) ? minutes : 0));
  const hours = Math.floor(safeMinutes / 60);
  const mins = safeMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
};

const toClockDraft = (minutesRaw: number): ClockDraft => {
  const minutes = Math.max(0, Math.min(1439, Number.isFinite(minutesRaw) ? Math.floor(minutesRaw) : 540));
  const hour24 = Math.floor(minutes / 60);
  const minute = minutes % 60;
  const period: 'AM' | 'PM' = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;

  const roundedMinute = MINUTE_OPTIONS.reduce((closest, candidate) => {
    const closestDelta = Math.abs(Number(closest) - minute);
    const candidateDelta = Math.abs(Number(candidate) - minute);
    return candidateDelta < closestDelta ? candidate : closest;
  }, MINUTE_OPTIONS[0]);

  return {
    hour: String(hour12),
    minute: roundedMinute,
    period,
  };
};

const toMinutesFromClockDraft = (value: ClockDraft): number | null => {
  const hour = Number(value.hour);
  const minute = Number(value.minute);

  if (!Number.isInteger(hour) || hour < 1 || hour > 12) {
    return null;
  }

  if (!Number.isInteger(minute) || !MINUTE_OPTIONS.includes(String(minute).padStart(2, '0'))) {
    return null;
  }

  if (value.period !== 'AM' && value.period !== 'PM') {
    return null;
  }

  const hour24 = value.period === 'PM'
    ? (hour % 12) + 12
    : hour % 12;

  return (hour24 * 60) + minute;
};

const formatMinutesToClockLabel = (minutesRaw: number): string => {
  const normalized = Math.max(0, Math.min(MAX_SELECTABLE_MINUTES, Math.floor(minutesRaw)));
  const hour24 = Math.floor(normalized / 60);
  const minute = normalized % 60;
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${String(minute).padStart(2, '0')} ${period}`;
};

const clampToQuarterStep = (minutesRaw: number): number => {
  const clamped = Math.max(0, Math.min(MAX_SELECTABLE_MINUTES, Math.floor(minutesRaw)));
  return Math.round(clamped / 15) * 15;
};

const getTemplateTypeColor = (type: string) => {
  switch (type) {
    case 'double-side-3chair':
      return 'bg-amber-500/70 border-amber-500/80';
    case 'double-side-2chair':
      return 'bg-emerald-500/70 border-emerald-500/80';
    case 'one-side-2chair':
    default:
      return 'bg-blue-500/70 border-blue-500/80';
  }
};

const getEntranceIndicatorStyle = (entranceSide: EntranceSide) => {
  switch (entranceSide) {
    case 'top':
      return 'top-0 left-1/2 -translate-x-1/2 h-1.5 w-12 rounded-b-md';
    case 'right':
      return 'right-0 top-1/2 -translate-y-1/2 h-12 w-1.5 rounded-l-md';
    case 'left':
      return 'left-0 top-1/2 -translate-y-1/2 h-12 w-1.5 rounded-r-md';
    case 'bottom':
    default:
      return 'bottom-0 left-1/2 -translate-x-1/2 h-1.5 w-12 rounded-t-md';
  }
};

const TemplateMiniPreview = ({ template, room }: { template: RoomDesignTemplate; room: RoomConfig }) => {
  return (
    <div className="relative mb-3 h-24 overflow-hidden rounded-lg border border-border/80 bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      <div className={cn('absolute bg-amber-500/90', getEntranceIndicatorStyle(room.entranceSide))} />
      {template.furniture.map((item, idx) => {
        const x = Math.max(0, Math.min(100, (item.x / Math.max(1, room.width)) * 100));
        const y = Math.max(0, Math.min(100, (item.y / Math.max(1, room.height)) * 100));
        const width = Math.max(3, Math.min(30, (item.length / Math.max(1, room.width)) * 100));
        const height = Math.max(3, Math.min(28, (item.width / Math.max(1, room.height)) * 100));

        return (
          <div
            key={`${template.templateId}-${item.id}-${idx}`}
            className={cn('absolute rounded-sm border', getTemplateTypeColor(item.type))}
            style={{
              left: `${x}%`,
              top: `${y}%`,
              width: `${width}%`,
              height: `${height}%`,
              transform: `rotate(${item.rotation}deg)`,
              transformOrigin: 'center',
            }}
            title={`${item.type} (${item.length}x${item.width})`}
          />
        );
      })}
    </div>
  );
};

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
  const [inventorySelectionDraft, setInventorySelectionDraft] = useState<InventorySelectionDraft>({
    useSelectedInventory: false,
    oneSide2ChairCount: 0,
    doubleSide2ChairCount: 0,
    doubleSide3ChairCount: 0,
  });
  const [roomAvailabilityDraft, setRoomAvailabilityDraft] = useState<AvailabilityDraft>({
    from: toClockDraft(540),
    to: toClockDraft(1020),
  });
  const [roomAvailabilityError, setRoomAvailabilityError] = useState<string | null>(null);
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

  const activeRoomCount = useMemo(() => rooms.filter((r) => r.isActive).length, [rooms]);

  const activeMetrics = useMemo(
    () => (activeRoom ? getRoomMetrics(activeRoom.furniture) : null),
    [activeRoom]
  );

  const selectedInventoryTotal = useMemo(
    () => inventorySelectionDraft.oneSide2ChairCount
      + inventorySelectionDraft.doubleSide2ChairCount
      + inventorySelectionDraft.doubleSide3ChairCount,
    [inventorySelectionDraft.doubleSide2ChairCount, inventorySelectionDraft.doubleSide3ChairCount, inventorySelectionDraft.oneSide2ChairCount]
  );

  const selectedInventoryValidationMessage = useMemo(() => {
    if (!activeRoom || !inventorySelectionDraft.useSelectedInventory) {
      return null;
    }

    if (selectedInventoryTotal <= 0) {
      return 'Select at least one table to generate an arrangement.';
    }

    const roomArea = Math.max(1, activeRoom.width * activeRoom.height);
    const maxTablesByRoomSize = Math.max(1, Math.floor(roomArea / MIN_AREA_PER_TABLE));
    if (selectedInventoryTotal > maxTablesByRoomSize) {
      return `Too many tables for this room size. Maximum recommended is ${maxTablesByRoomSize} tables.`;
    }

    const selectedArea = estimateSelectedFurnitureArea(inventorySelectionDraft);
    const maxAllowedArea = roomArea * MAX_FURNITURE_AREA_RATIO;
    if (selectedArea > maxAllowedArea) {
      const usedRatio = Math.round((selectedArea / roomArea) * 1000) / 10;
      return `Selected tables use too much floor area (${usedRatio}%). Reduce counts to stay below 50%.`;
    }

    return null;
  }, [activeRoom, inventorySelectionDraft, selectedInventoryTotal]);

  const draftFromMinutes = useMemo(
    () => toMinutesFromClockDraft(roomAvailabilityDraft.from) ?? 540,
    [roomAvailabilityDraft.from]
  );

  const draftToMinutes = useMemo(
    () => toMinutesFromClockDraft(roomAvailabilityDraft.to) ?? 1020,
    [roomAvailabilityDraft.to]
  );

  const openTimeOptions = useMemo(() => {
    const options: number[] = [];
    for (let minutes = 0; minutes <= MAX_SELECTABLE_MINUTES; minutes += 15) {
      if (minutes < draftToMinutes) {
        options.push(minutes);
      }
    }
    return options;
  }, [draftToMinutes]);

  const closeTimeOptions = useMemo(() => {
    const options: number[] = [];
    for (let minutes = 0; minutes <= MAX_SELECTABLE_MINUTES; minutes += 15) {
      if (minutes > draftFromMinutes) {
        options.push(minutes);
      }
    }
    return options;
  }, [draftFromMinutes]);

  useEffect(() => {
    setTemplates([]);
    setSelectedTemplateId('');
    setTemplateMessage('');
  }, [activeRoomId]);

  useEffect(() => {
    if (!activeRoom) {
      return;
    }

    const normalizedWindow = sanitizeAvailabilityMinutes(activeRoom.availableFromMinutes, activeRoom.availableToMinutes);

    setRoomAvailabilityDraft({
      from: toClockDraft(normalizedWindow.from),
      to: toClockDraft(normalizedWindow.to),
    });
    setRoomAvailabilityError(null);
  }, [activeRoom]);

  useEffect(() => {
    if (!activeRoom) {
      return;
    }

    const nextCounts = countInventoryByType(activeRoom.furniture);
    setInventorySelectionDraft((prev) => ({
      ...prev,
      ...nextCounts,
    }));
  }, [activeRoom]);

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

  const toggleRoomActive = useCallback(async (id: string) => {
    const room = rooms.find((r) => r.id === id);
    if (!room) return;
    try {
      // Optimistic update
      setRooms((prev) => prev.map((r) => r.id === id ? { ...r, isActive: !r.isActive } : r));
      setSaveTone('saving');
      setSaveMessage(`${room.isActive ? 'Deactivating' : 'Activating'} ${room.name}...`);
      const updated = await studyRoomService.toggleActive(id);
      setRooms((prev) => prev.map((r) => r.id === id ? updated : r));
      setSaveTone('saved');
      setSaveMessage(`${updated.name} is now ${updated.isActive ? 'active — visible for booking' : 'inactive — hidden from booking'}.`);
    } catch (error) {
      // Revert optimistic update
      setRooms((prev) => prev.map((r) => r.id === id ? { ...r, isActive: room.isActive } : r));
      setSaveTone('error');
      setSaveMessage(error instanceof Error ? error.message : `Could not update ${room.name}.`);
    }
  }, [rooms]);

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

  const saveActiveRoomAvailability = useCallback(async () => {
    if (!activeRoom) {
      return;
    }

    const fromMinutes = toMinutesFromClockDraft(roomAvailabilityDraft.from);
    const toMinutes = toMinutesFromClockDraft(roomAvailabilityDraft.to);

    if (fromMinutes === null || toMinutes === null) {
      setRoomAvailabilityError('Please enter a valid open and close time.');
      return;
    }

    if (toMinutes <= fromMinutes) {
      setRoomAvailabilityError('Closing time must be later than opening time.');
      return;
    }

    setRoomAvailabilityError(null);
    setSaveTone('saving');
    setSaveMessage(`Saving room availability for ${activeRoom.name}...`);

    try {
      await persistRoom(
        {
          ...activeRoom,
          availableFromMinutes: fromMinutes,
          availableToMinutes: toMinutes,
          updatedAt: new Date().toISOString(),
        },
        `${activeRoom.name} availability updated.`
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Could not save room availability.';
      setRoomAvailabilityError(message);
      setSaveTone('error');
      setSaveMessage(message);
    }
  }, [activeRoom, persistRoom, roomAvailabilityDraft.from, roomAvailabilityDraft.to]);

  const updateClockDraft = useCallback((type: 'from' | 'to', field: keyof ClockDraft, value: string) => {
    setRoomAvailabilityDraft((prev) => ({
      ...(() => {
        const next: AvailabilityDraft = {
          ...prev,
          [type]: {
            ...prev[type],
            [field]: value,
          },
        };

        const openMinutes = toMinutesFromClockDraft(next.from);
        const closeMinutes = toMinutesFromClockDraft(next.to);

        if (openMinutes !== null && closeMinutes !== null && closeMinutes <= openMinutes) {
          if (type === 'from') {
            const autoClose = clampToQuarterStep(openMinutes + 60);
            next.to = toClockDraft(autoClose);
          } else {
            const autoOpen = clampToQuarterStep(closeMinutes - 60);
            next.from = toClockDraft(autoOpen);
          }
        }

        return next;
      })(),
    }));
    setRoomAvailabilityError(null);
  }, []);

  const updateAvailabilityByDropdown = useCallback((type: 'from' | 'to', value: string) => {
    const selectedMinutes = Number(value);
    if (!Number.isInteger(selectedMinutes)) {
      return;
    }

    setRoomAvailabilityDraft((prev) => {
      const next: AvailabilityDraft = {
        ...prev,
        [type]: toClockDraft(selectedMinutes),
      };

      const openMinutes = toMinutesFromClockDraft(next.from);
      const closeMinutes = toMinutesFromClockDraft(next.to);
      if (openMinutes !== null && closeMinutes !== null && closeMinutes <= openMinutes) {
        if (type === 'from') {
          next.to = toClockDraft(clampToQuarterStep(openMinutes + 60));
        } else {
          next.from = toClockDraft(clampToQuarterStep(closeMinutes - 60));
        }
      }

      return next;
    });

    setRoomAvailabilityError(null);
  }, []);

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

  const updateInventoryCount = useCallback((field: keyof Omit<InventorySelectionDraft, 'useSelectedInventory'>, valueRaw: string) => {
    const parsed = Number(valueRaw);
    const safeValue = Number.isFinite(parsed) ? Math.max(0, Math.min(200, Math.floor(parsed))) : 0;

    setInventorySelectionDraft((prev) => ({
      ...prev,
      [field]: safeValue,
    }));
  }, []);

  const useCurrentInventoryCounts = useCallback(() => {
    if (!activeRoom) {
      return;
    }

    setInventorySelectionDraft((prev) => ({
      ...prev,
      ...countInventoryByType(activeRoom.furniture),
    }));
  }, [activeRoom]);

  const generateTemplates = useCallback(async () => {
    if (!activeRoom) {
      return;
    }

    if (inventorySelectionDraft.useSelectedInventory && selectedInventoryValidationMessage) {
      setTemplateMessage(selectedInventoryValidationMessage);
      return;
    }

    setIsGeneratingTemplates(true);
    setTemplateMessage('Generating layout templates...');

    try {
      const response = await studyRoomService.generateTemplates(activeRoom.id, {
        templateCount: DEFAULT_TEMPLATE_COUNT,
        oneSide2ChairCount: inventorySelectionDraft.useSelectedInventory ? inventorySelectionDraft.oneSide2ChairCount : undefined,
        doubleSide2ChairCount: inventorySelectionDraft.useSelectedInventory ? inventorySelectionDraft.doubleSide2ChairCount : undefined,
        doubleSide3ChairCount: inventorySelectionDraft.useSelectedInventory ? inventorySelectionDraft.doubleSide3ChairCount : undefined,
        useSelectedInventory: inventorySelectionDraft.useSelectedInventory,
      });
      const templateList = response.templates as RoomDesignTemplate[];
      setTemplates(templateList);
      setSelectedTemplateId(templateList[0]?.templateId ?? '');
      setTemplateMessage(response.message || `Generated ${templateList.length} templates.`);
    } catch (error) {
      setTemplateMessage(error instanceof Error ? error.message : 'Failed to generate templates.');
    } finally {
      setIsGeneratingTemplates(false);
    }
  }, [
    activeRoom,
    inventorySelectionDraft.doubleSide2ChairCount,
    inventorySelectionDraft.doubleSide3ChairCount,
    inventorySelectionDraft.oneSide2ChairCount,
    inventorySelectionDraft.useSelectedInventory,
    selectedInventoryValidationMessage,
  ]);

  const applyTemplateById = useCallback((templateId: string) => {
    if (!templateId) {
      return;
    }

    const template = templates.find((item) => item.templateId === templateId);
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

    // Validate capacity of the template against the room
    if (activeRoom) {
      const capacityCheck = checkFurnitureCapacity([], activeRoom.width, activeRoom.height, undefined, undefined);
      const roomArea = activeRoom.width * activeRoom.height;
      const templateArea = mappedFurniture.reduce((sum, f) => sum + f.length * f.width, 0);
      const maxCount = capacityCheck.maxCount;

      if (mappedFurniture.length > maxCount) {
        setTemplateMessage(`Template has ${mappedFurniture.length} tables but room fits max ${maxCount}. Template applied — consider removing some tables.`);
      } else if (roomArea > 0 && templateArea / roomArea > 0.50) {
        const pct = Math.round((templateArea / roomArea) * 100);
        setTemplateMessage(`Template uses ${pct}% of room area (max 50%). Applied — consider reducing furniture sizes.`);
      }
    }

    // Check for overlaps in the template
    const overlaps = countOverlaps(mappedFurniture);
    if (overlaps > 0) {
      setTemplateMessage(`Template applied with ${overlaps} overlapping furniture pair${overlaps > 1 ? 's' : ''}. Drag items apart to fix.`);
    }

    updateFurniture(mappedFurniture);
    setIsFurniturePanelCollapsed(false);
    setSaveTone('saving');
    setSaveMessage(`Template applied: ${template.name}. You can now fine-tune it.`);
    setTemplateMessage('Template applied. Drag tables to move, use rotate/delete tools, and press arrow keys for precise adjustments.');
  }, [templates, updateFurniture]);

  const applyTemplate = useCallback(() => {
    applyTemplateById(selectedTemplateId);
  }, [applyTemplateById, selectedTemplateId]);

  const handleTemplateCardClick = useCallback((templateId: string) => {
    setSelectedTemplateId(templateId);
    applyTemplateById(templateId);
  }, [applyTemplateById]);

  const saveToneClasses: Record<SaveTone, string> = {
    idle: 'border-border bg-muted/70 text-muted-foreground',
    saving: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
    saved: 'border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-300',
    error: 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300',
  };

  if (isLoading) {
    return (
      <div className="min-h-full flex flex-col gap-4">
        {/* Header card skeleton */}
        <div className="rounded-2xl border border-border bg-card shadow-card p-5">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div className="flex items-start gap-4">
              <Skeleton className="w-12 h-12 rounded-xl flex-shrink-0" />
              <div className="space-y-2">
                <Skeleton className="h-7 w-48" />
                <Skeleton className="h-4 w-80" />
                <Skeleton className="h-7 w-36 rounded-lg" />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Skeleton className="h-9 w-28 rounded-xl" />
              <Skeleton className="h-9 w-28 rounded-xl" />
              <Skeleton className="h-9 w-28 rounded-xl" />
            </div>
          </div>
        </div>
        {/* Main content: sidebar list + canvas area */}
        <div className="flex flex-col md:flex-row gap-4 flex-1">
          {/* Room list sidebar skeleton */}
          <div className="w-full md:w-64 rounded-2xl border border-border bg-card shadow-card p-4 space-y-3 flex-shrink-0">
            <Skeleton className="h-5 w-24 mb-2" />
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="rounded-xl border border-border p-3 space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
            ))}
            <Skeleton className="h-10 w-full rounded-xl mt-2" />
          </div>
          {/* Canvas area skeleton */}
          <div className="flex-1 rounded-2xl border border-border bg-card shadow-card p-4">
            <Skeleton className="h-full w-full rounded-xl min-h-[300px] sm:min-h-[400px]" />
          </div>
          {/* Furniture panel skeleton */}
          <div className="hidden md:block w-56 rounded-2xl border border-border bg-card shadow-card p-4 space-y-3 flex-shrink-0">
            <Skeleton className="h-5 w-28 mb-2" />
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-3 p-2 rounded-lg border border-border">
                <Skeleton className="w-10 h-10 rounded-lg flex-shrink-0" />
                <Skeleton className="h-3.5 w-24" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full flex flex-col gap-4 pb-3">
      <div className="rounded-2xl border border-border bg-card shadow-card">
        <div className="flex flex-col sm:flex-row items-start justify-between px-4 sm:px-5 py-4 sm:py-5 gap-4 border-b border-border">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center text-white shadow-md">
              <BookOpen size={22} className="text-white" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-foreground">Study Area Creator</h1>
              <p className="mt-1 max-w-2xl text-xs sm:text-sm text-muted-foreground leading-relaxed">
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

        <div className="grid gap-3 px-5 py-4 grid-cols-2 sm:grid-cols-4">
          <div className="rounded-xl p-4 border border-border bg-card">
            <p className="text-xs text-muted-foreground">Rooms</p>
            <p className="mt-1 text-2xl font-bold text-primary">{rooms.length}</p>
            <p className="mt-1 text-[10px] text-muted-foreground">
              <span className="text-green-600 dark:text-green-400 font-semibold">{activeRoomCount} active</span>
              {rooms.length - activeRoomCount > 0 && (
                <> · {rooms.length - activeRoomCount} inactive</>
              )}
            </p>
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
        <div className="hidden lg:grid gap-3 grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl p-4 border border-border bg-card shadow-card">
            <p className="text-xs text-muted-foreground">Active Room</p>
            <div className="mt-1 flex items-center gap-2">
              <p className="text-base font-semibold text-foreground">{activeRoom.name}</p>
              <span className={cn(
                'text-[9px] font-bold px-1.5 py-0.5 rounded-full',
                activeRoom.isActive
                  ? 'bg-green-500/15 text-green-600 dark:text-green-400'
                  : 'bg-muted text-muted-foreground'
              )}>
                {activeRoom.isActive ? 'ACTIVE' : 'INACTIVE'}
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{activeRoom.width / 100}m × {activeRoom.height / 100}m · {activeRoom.shape}</p>
            <p className="mt-1 text-xs text-muted-foreground">Entrance: {activeRoom.entranceSide}</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Booking window: {formatMinutesAsTime(activeRoom.availableFromMinutes)} - {formatMinutesAsTime(activeRoom.availableToMinutes)}
            </p>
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
            <p className="text-xs text-muted-foreground">Room Booking Window</p>
            <div className="mt-2 space-y-2">
              <div className="rounded-lg border border-border bg-muted/60 px-2 py-2">
                <p className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-muted-foreground"><Clock3 size={12} /> Open</p>
                <select
                  value={String(draftFromMinutes)}
                  onChange={(event) => updateAvailabilityByDropdown('from', event.target.value)}
                  className="w-full rounded-md border border-border bg-card px-2 py-1.5 text-xs text-foreground"
                >
                  {openTimeOptions.map((minutes) => (
                    <option key={`open-${minutes}`} value={minutes}>{formatMinutesToClockLabel(minutes)}</option>
                  ))}
                </select>
              </div>

              <div className="rounded-lg border border-border bg-muted/60 px-2 py-2">
                <p className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-muted-foreground"><Clock3 size={12} /> Close</p>
                <select
                  value={String(draftToMinutes)}
                  onChange={(event) => updateAvailabilityByDropdown('to', event.target.value)}
                  className="w-full rounded-md border border-border bg-card px-2 py-1.5 text-xs text-foreground"
                >
                  {closeTimeOptions.map((minutes) => (
                    <option key={`close-${minutes}`} value={minutes}>{formatMinutesToClockLabel(minutes)}</option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void saveActiveRoomAvailability()}
              className="mt-2 w-full rounded-lg border border-primary/20 bg-primary/10 px-2 py-1.5 text-xs font-semibold text-primary hover:bg-primary/15"
            >
              Save Booking Window
            </button>
            {roomAvailabilityError ? (
              <p className="mt-1 text-[11px] text-red-600">{roomAvailabilityError}</p>
            ) : (
              <p className="mt-1 text-[11px] text-muted-foreground">Students can book only inside this room time range.</p>
            )}
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row flex-1 min-h-[500px] md:min-h-[640px] overflow-auto rounded-2xl border border-border bg-card shadow-card">
        <RoomListSidebar
          rooms={rooms}
          activeRoomId={activeRoomId}
          onSelectRoom={setActiveRoomId}
          onDeleteRoom={(roomId) => {
            void deleteRoom(roomId);
          }}
          onToggleActive={(roomId) => {
            void toggleRoomActive(roomId);
          }}
          onCreateRoom={() => setShowCreateModal(true)}
          collapsed={isRoomSidebarCollapsed}
          onToggleCollapse={() => setIsRoomSidebarCollapsed((current) => !current)}
        />

        {activeRoom ? (
          <div className="flex min-w-0 min-h-0 flex-1 flex-col border-r border-border overflow-y-auto">
            <div className="border-b border-border bg-gradient-to-r from-primary/5 via-card to-emerald-500/5 px-3 py-3 sm:py-4 md:px-4">
              <div className="flex flex-col gap-3 sm:flex-wrap sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
                    <Sparkles size={12} />
                    AI Arrangement
                  </div>
                  <h3 className="mt-3 text-base font-semibold text-foreground">Generate layout options for {activeRoom.name}</h3>
                  <p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">
                    Choose how many tables you need per type or reuse the current room inventory, then generate 5 auto-arranged templates optimized to use the full room effectively.
                  </p>
                </div>

                <div className="flex w-full flex-col gap-2 sm:w-auto sm:min-w-[300px]">
                  <div className="rounded-xl border border-border bg-card/80 p-3">
                    <label className="mb-2 flex items-center gap-2 text-xs font-medium text-foreground">
                      <input
                        type="checkbox"
                        checked={inventorySelectionDraft.useSelectedInventory}
                        onChange={(event) => setInventorySelectionDraft((prev) => ({ ...prev, useSelectedInventory: event.target.checked }))}
                        className="h-3.5 w-3.5 rounded border-border"
                      />
                      Use selected table counts for AI
                    </label>

                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <p className="mb-1 text-[10px] font-medium text-muted-foreground">2-Chair</p>
                        <input
                          type="number"
                          min={0}
                          max={200}
                          value={inventorySelectionDraft.oneSide2ChairCount}
                          onChange={(event) => updateInventoryCount('oneSide2ChairCount', event.target.value)}
                          disabled={!inventorySelectionDraft.useSelectedInventory}
                          className="h-8 w-full rounded-lg border border-border bg-card px-2 text-xs text-foreground disabled:cursor-not-allowed disabled:opacity-60"
                        />
                      </div>
                      <div>
                        <p className="mb-1 text-[10px] font-medium text-muted-foreground">4-Chair</p>
                        <input
                          type="number"
                          min={0}
                          max={200}
                          value={inventorySelectionDraft.doubleSide2ChairCount}
                          onChange={(event) => updateInventoryCount('doubleSide2ChairCount', event.target.value)}
                          disabled={!inventorySelectionDraft.useSelectedInventory}
                          className="h-8 w-full rounded-lg border border-border bg-card px-2 text-xs text-foreground disabled:cursor-not-allowed disabled:opacity-60"
                        />
                      </div>
                      <div>
                        <p className="mb-1 text-[10px] font-medium text-muted-foreground">6-Chair</p>
                        <input
                          type="number"
                          min={0}
                          max={200}
                          value={inventorySelectionDraft.doubleSide3ChairCount}
                          onChange={(event) => updateInventoryCount('doubleSide3ChairCount', event.target.value)}
                          disabled={!inventorySelectionDraft.useSelectedInventory}
                          className="h-8 w-full rounded-lg border border-border bg-card px-2 text-xs text-foreground disabled:cursor-not-allowed disabled:opacity-60"
                        />
                      </div>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
                      <span>Total selected tables: {selectedInventoryTotal}</span>
                      <button
                        type="button"
                        onClick={useCurrentInventoryCounts}
                        className="rounded-md border border-border px-2 py-1 font-medium text-foreground hover:bg-muted"
                      >
                        Sync From Room
                      </button>
                    </div>

                    {inventorySelectionDraft.useSelectedInventory && selectedInventoryValidationMessage && (
                      <p className="mt-2 rounded-md border border-red-500/30 bg-red-500/10 px-2 py-1.5 text-[11px] text-red-700 dark:text-red-300">
                        {selectedInventoryValidationMessage}
                      </p>
                    )}
                  </div>

                  <button
                    onClick={() => void generateTemplates()}
                    disabled={!activeRoom || isGeneratingTemplates || Boolean(selectedInventoryValidationMessage)}
                    className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary/10 px-4 text-xs font-semibold text-primary transition-colors hover:bg-primary/15 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {isGeneratingTemplates ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                    Generate 5 AI Arrangements
                  </button>
                </div>
              </div>

              <div className="mt-4 grid gap-3 xl:grid-cols-[minmax(0,1fr)_auto]">
                <div className="rounded-xl border border-border/80 bg-card/80 px-4 py-3 text-xs text-muted-foreground">
                  {templateMessage || (inventorySelectionDraft.useSelectedInventory
                    ? 'AI will use your selected table-type counts and auto-arrange them for full-room coverage.'
                    : activeRoom.furniture.length === 0
                      ? 'No furniture is placed yet. Turn on selected table counts above to generate layouts from scratch.'
                      : 'AI will use the current room furniture inventory. You can switch to selected table counts anytime.')}
                </div>

                <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
                  <select
                    value={selectedTemplateId}
                    onChange={(event) => setSelectedTemplateId(event.target.value)}
                    disabled={templates.length === 0}
                    className="h-10 w-full rounded-xl border border-border bg-card px-3 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:cursor-not-allowed disabled:opacity-40 sm:min-w-[250px]"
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
                    className="h-10 w-full rounded-xl border border-emerald-500/20 bg-emerald-500/10 px-4 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-500/15 disabled:cursor-not-allowed disabled:opacity-40 dark:text-emerald-300 sm:w-auto"
                  >
                    Apply To This Room
                  </button>
                </div>
              </div>

              {templates.length > 0 && (
                <div className="mt-4 grid gap-3 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
                  {templates.map((template) => {
                    const isSelected = template.templateId === selectedTemplateId;
                    return (
                      <button
                        key={template.templateId}
                        type="button"
                        onClick={() => handleTemplateCardClick(template.templateId)}
                        className={cn(
                          'rounded-xl border px-4 py-3 text-left transition-all',
                          isSelected
                            ? 'border-primary/40 bg-primary/10 shadow-sm'
                            : 'border-border bg-card/80 hover:border-primary/20 hover:bg-primary/5'
                        )}
                      >
                        <TemplateMiniPreview template={template} room={activeRoom} />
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
            'hidden md:block flex-shrink-0 border-l border-border bg-card overflow-hidden transition-all duration-200',
            isFurniturePanelCollapsed ? 'w-14 lg:w-16' : 'w-48 lg:w-56 xl:w-64 2xl:w-72'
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
