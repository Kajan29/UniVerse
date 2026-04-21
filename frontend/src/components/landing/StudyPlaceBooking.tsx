import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { CalendarClock, CheckCircle2, Loader2, LogIn, MapPin, Users } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SectionLabel, SectionHeading } from "@/components/landing/SectionComponents";
import { useAuth } from "@/context/AuthContext";
import { studyAreaBookingService, type StudyAreaChairAvailability, type StudyAreaRoom, type StudySeatBooking, type StudySeatReportReason } from "@/services/studyAreaBookingService";
import { RoomBookingCanvas } from "@/components/landing/RoomBookingCanvas";

type UiChairStatus = "available" | "booked" | "in-use";

type TimeSlotOption = { label: string; value: string };

const getTodayString = (): string => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

const toUtcDateInputValue = (date: Date): string => {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`;
};

const toUtcTimeInputValue = (date: Date): string => {
  return `${String(date.getUTCHours()).padStart(2, "0")}:${String(date.getUTCMinutes()).padStart(2, "0")}`;
};

const formatUtcDateTime = (value: string): string => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(parsed);
};

const formatUtcTimeOnly = (value: string): string => {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "-";
  }

  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: "UTC",
  }).format(parsed);
};

const toUtcIsoString = (value: string): string => {
  const hasTimezone = /z$|[+-]\d{2}:?\d{2}$/i.test(value);
  const normalized = hasTimezone ? value : `${value}Z`;
  return new Date(normalized).toISOString();
};

const buildSlotUtc = (date: string, slot: string): { startUtc: string; endUtc: string } | null => {
  if (!date || !slot) {
    return null;
  }

  const [startTime, endTime] = slot.split("-");
  if (!startTime || !endTime) {
    return null;
  }

  const start = new Date(`${date}T${startTime}:00.000Z`);
  const end = new Date(`${date}T${endTime}:00.000Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return null;
  }

  return {
    startUtc: start.toISOString(),
    endUtc: end.toISOString(),
  };
};

const minutesToTimeValue = (minutes: number): string => {
  const parsed = Number.isFinite(minutes) ? minutes : 0;
  const safeMinutes = Math.max(0, Math.min(1439, parsed));
  const hours = Math.floor(safeMinutes / 60);
  const mins = safeMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
};

const sanitizeRoomWindow = (fromMinutesRaw: number, toMinutesRaw: number): { from: number; to: number } => {
  const fromParsed = Number.isFinite(fromMinutesRaw) ? fromMinutesRaw : 540;
  const toParsed = Number.isFinite(toMinutesRaw) ? toMinutesRaw : 1020;

  const from = Math.max(0, Math.min(1439, Math.floor(fromParsed)));
  const to = Math.max(1, Math.min(1440, Math.floor(toParsed)));

  if (to <= from) {
    return { from: 540, to: 1020 };
  }

  return { from, to };
};

const formatRoomWindow = (fromMinutes: number, toMinutes: number): string => {
  const normalized = sanitizeRoomWindow(fromMinutes, toMinutes);
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Math.floor(normalized.from / 60), normalized.from % 60, 0, 0);
  const to = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Math.floor(normalized.to / 60), normalized.to % 60, 0, 0);

  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime())) {
    return "9:00 AM - 5:00 PM";
  }

  return `${format(from, "p")} - ${format(to, "p")}`;
};

const buildRoomTimeSlots = (room: StudyAreaRoom | null, date: string, now: Date): TimeSlotOption[] => {
  if (!room || !date) {
    return [];
  }

  const normalized = sanitizeRoomWindow(room.availableFromMinutes, room.availableToMinutes);
  const fromMinutes = normalized.from;
  const toMinutes = normalized.to;
  if (toMinutes <= fromMinutes)
  {
    return [];
  }

  const slotDuration = 60;
  const slots: TimeSlotOption[] = [];
  const isToday = date === getTodayString();

  for (let cursor = fromMinutes; cursor + slotDuration <= toMinutes; cursor += slotDuration)
  {
    const startValue = minutesToTimeValue(cursor);
    const endValue = minutesToTimeValue(cursor + slotDuration);
    const startDate = new Date(`${date}T${startValue}:00`);
    const endDate = new Date(`${date}T${endValue}:00`);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      continue;
    }

    if (isToday && endDate.getTime() <= now.getTime()) {
      continue;
    }

    slots.push({
      value: `${startValue}-${endValue}`,
      label: `${format(startDate, "p")} - ${format(endDate, "p")}`,
    });
  }

  return slots;
};

const StudyPlaceBooking = () => {
  const { isAuthenticated, user } = useAuth();

  const [rooms, setRooms] = useState<StudyAreaRoom[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [isBookingDialogOpen, setIsBookingDialogOpen] = useState<boolean>(false);
  const [selectedDate, setSelectedDate] = useState<string>(getTodayString());
  const [selectedTimeSlot, setSelectedTimeSlot] = useState<string>("");
  const [availability, setAvailability] = useState<StudyAreaChairAvailability[]>([]);
  const [selectedChairId, setSelectedChairId] = useState<string>("");
  const [loadingRooms, setLoadingRooms] = useState<boolean>(true);
  const [loadingAvailability, setLoadingAvailability] = useState<boolean>(false);
  const [isBooking, setIsBooking] = useState<boolean>(false);
  const [myBookings, setMyBookings] = useState<StudySeatBooking[]>([]);
  const [loadingMyBookings, setLoadingMyBookings] = useState<boolean>(false);
  const [cancellingBookingId, setCancellingBookingId] = useState<number | null>(null);
  const [reportingBookingId, setReportingBookingId] = useState<number | null>(null);
  const [selectedReportBookingId, setSelectedReportBookingId] = useState<number | null>(null);
  const [isReportDialogOpen, setIsReportDialogOpen] = useState<boolean>(false);
  const [reportReason, setReportReason] = useState<StudySeatReportReason>("user-not-present");
  const [reportDetails, setReportDetails] = useState<string>("");
  const [banner, setBanner] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const isStudentUser = isAuthenticated && user?.userType === "User";

  const selectedRoom = useMemo(
    () => rooms.find((room) => room.id === selectedRoomId) ?? null,
    [rooms, selectedRoomId]
  );

  const selectedSlotUtc = useMemo(
    () => buildSlotUtc(selectedDate, selectedTimeSlot),
    [selectedDate, selectedTimeSlot]
  );

  const availableTimeSlots = useMemo<TimeSlotOption[]>(
    () => buildRoomTimeSlots(selectedRoom, selectedDate, new Date()),
    [selectedRoom, selectedDate]
  );

  const displayChairs = useMemo<StudyAreaChairAvailability[]>(() => {
    if (availability.length > 0) {
      return availability;
    }

    if (!selectedRoom || selectedRoom.chairs.length === 0) {
      return [];
    }

    return selectedRoom.chairs.map((chair) => ({
      ...chair,
      status: "available",
      statusText: "Available",
    }));
  }, [availability, selectedRoom]);

  const selectedChair = useMemo(
    () => displayChairs.find((chair) => chair.chairId === selectedChairId) ?? null,
    [displayChairs, selectedChairId]
  );

  useEffect(() => {
    const loadRooms = async () => {
      try {
        setLoadingRooms(true);
        const data = await studyAreaBookingService.getRooms();
        setRooms(data);
        if (data.length > 0) {
          setSelectedRoomId((prev) => prev ?? data[0].id);
        }
      } catch (error) {
        setBanner({
          type: "error",
          message: error instanceof Error ? error.message : "Failed to load study rooms.",
        });
      } finally {
        setLoadingRooms(false);
      }
    };

    loadRooms();
  }, []);

  useEffect(() => {
    if (availableTimeSlots.length === 0) {
      setSelectedTimeSlot("");
      return;
    }

    const stillValid = availableTimeSlots.some((slot) => slot.value === selectedTimeSlot);
    if (!stillValid) {
      setSelectedTimeSlot(availableTimeSlots[0].value);
    }
  }, [availableTimeSlots, selectedTimeSlot]);

  useEffect(() => {
    const loadAvailability = async () => {
      if (!isBookingDialogOpen || !selectedRoomId || !selectedSlotUtc) {
        return;
      }

      try {
        setLoadingAvailability(true);
        const response = await studyAreaBookingService.getAvailability(selectedRoomId, selectedSlotUtc.startUtc, selectedSlotUtc.endUtc);
        setAvailability(response.chairs);

        const selectedChairStillAvailable = response.chairs.some((chair) =>
          chair.chairId === selectedChairId && chair.status === "available"
        );
        if (!selectedChairStillAvailable) {
          setSelectedChairId("");
        }
      } catch (error) {
        setAvailability([]);
        setBanner({
          type: "error",
          message: error instanceof Error ? error.message : "Failed to load chair availability.",
        });
      } finally {
        setLoadingAvailability(false);
      }
    };

    loadAvailability();
  }, [isBookingDialogOpen, selectedRoomId, selectedSlotUtc, selectedChairId]);

  useEffect(() => {
    const loadMyBookings = async () => {
      if (!isBookingDialogOpen || !isStudentUser) {
        setMyBookings([]);
        return;
      }

      try {
        setLoadingMyBookings(true);
        const bookings = await studyAreaBookingService.getMyBookings();
        setMyBookings(bookings);
      } catch (error) {
        setBanner({
          type: "error",
          message: error instanceof Error ? error.message : "Failed to load your bookings.",
        });
      } finally {
        setLoadingMyBookings(false);
      }
    };

    loadMyBookings();
  }, [isBookingDialogOpen, isStudentUser]);

  const existingMyBooking = useMemo(() => {
    if (!selectedSlotUtc) {
      return null;
    }

    const selectedStart = Date.parse(selectedSlotUtc.startUtc);
    const selectedEnd = Date.parse(selectedSlotUtc.endUtc);
    if (Number.isNaN(selectedStart) || Number.isNaN(selectedEnd)) {
      return null;
    }

    const activeOrPending = myBookings
      .filter((booking) => {
        if (booking.status !== "confirmed" && booking.status !== "pending") {
          return false;
        }

        const bookingStart = Date.parse(booking.startTimeUtc);
        const bookingEnd = Date.parse(booking.endTimeUtc);
        if (Number.isNaN(bookingStart) || Number.isNaN(bookingEnd)) {
          return false;
        }

        return bookingStart < selectedEnd && selectedStart < bookingEnd;
      })
      .sort((a, b) => Date.parse(a.startTimeUtc) - Date.parse(b.startTimeUtc));

    return activeOrPending[0] ?? null;
  }, [myBookings, selectedSlotUtc]);

  const overlapBookingMessage = useMemo(() => {
    if (!existingMyBooking) {
      return "";
    }

    return `You already have a ${existingMyBooking.status} booking for ${existingMyBooking.chairLabel} (${existingMyBooking.roomName}) in this time slot: ${formatUtcDateTime(existingMyBooking.startTimeUtc)} - ${formatUtcTimeOnly(existingMyBooking.endTimeUtc)}. Please choose another slot or cancel this booking first.`;
  }, [existingMyBooking]);

  const myBookingIds = useMemo(() => {
    return new Set(
      myBookings
        .filter((booking) => booking.status === "confirmed" || booking.status === "pending")
        .map((booking) => booking.id)
    );
  }, [myBookings]);

  const reportableBookings = useMemo(() => {

    return displayChairs
      .filter((chair) =>
        (chair.status === "booked" || chair.status === "in-use")
        && typeof chair.bookingId === "number"
        && !myBookingIds.has(chair.bookingId as number))
      .map((chair) => ({
        bookingId: chair.bookingId as number,
        chairLabel: chair.label,
        status: chair.status,
        statusText: chair.statusText,
      }));
  }, [displayChairs, myBookings]);

  const selectedReportBooking = useMemo(() => {
    if (!selectedReportBookingId) {
      return null;
    }

    return reportableBookings.find((item) => item.bookingId === selectedReportBookingId) ?? null;
  }, [reportableBookings, selectedReportBookingId]);

  useEffect(() => {
    if (!selectedReportBookingId) {
      return;
    }

    if (!reportableBookings.some((item) => item.bookingId === selectedReportBookingId)) {
      setSelectedReportBookingId(null);
    }
  }, [reportableBookings, selectedReportBookingId]);

  const isSelectedSlotActiveNow = useMemo(() => {
    if (!selectedSlotUtc) {
      return false;
    }

    const now = Date.now();
    const start = Date.parse(selectedSlotUtc.startUtc);
    const end = Date.parse(selectedSlotUtc.endUtc);
    if (Number.isNaN(start) || Number.isNaN(end)) {
      return false;
    }

    return start <= now && now < end;
  }, [selectedSlotUtc]);

  const handleBook = async () => {
    if (!selectedRoom || !selectedSlotUtc || !selectedChair) {
      return;
    }

    if (!isStudentUser) {
      setBanner({
        type: "error",
        message: "Only logged-in students can make study area bookings.",
      });
      return;
    }

    if (existingMyBooking) {
      setBanner({
        type: "error",
        message: overlapBookingMessage,
      });
      return;
    }

    try {
      setIsBooking(true);
      const createdBooking = await studyAreaBookingService.createBooking({
        roomId: selectedRoom.id,
        chairId: selectedChair.chairId,
        startTimeUtc: selectedSlotUtc.startUtc,
        endTimeUtc: selectedSlotUtc.endUtc,
      });

      setBanner({
        type: "success",
        message: `Booking request sent for ${selectedChair.label} in ${selectedRoom.name}. Waiting for admin confirmation.`,
      });
      setSelectedChairId("");
      setIsBookingDialogOpen(false);

      const refreshed = await studyAreaBookingService.getAvailability(selectedRoom.id, selectedSlotUtc.startUtc, selectedSlotUtc.endUtc);
      setAvailability(refreshed.chairs);
    } catch (error) {
      setBanner({
        type: "error",
        message: error instanceof Error ? error.message : "Could not complete the booking.",
      });
    } finally {
      setIsBooking(false);
    }
  };

  const handleCancelOverlappingBooking = async () => {
    if (!existingMyBooking) {
      return;
    }

    try {
      setCancellingBookingId(existingMyBooking.id);
      const cancelledBooking = await studyAreaBookingService.cancelMyBooking(existingMyBooking.id);

      const refreshedBookings = await studyAreaBookingService.getMyBookings();
      setMyBookings(refreshedBookings);

      setBanner({
        type: "success",
        message: `Booking for ${cancelledBooking.chairLabel} has been cancelled.`,
      });

      const cancelledStart = new Date(cancelledBooking.startTimeUtc);
      const cancelledEnd = new Date(cancelledBooking.endTimeUtc);
      const cancelledDate = toUtcDateInputValue(cancelledStart);
      const cancelledSlot = `${toUtcTimeInputValue(cancelledStart)}-${toUtcTimeInputValue(cancelledEnd)}`;

      setSelectedRoomId(cancelledBooking.roomId);
      setSelectedDate(cancelledDate);
      setSelectedTimeSlot(cancelledSlot);
      setSelectedChairId("");

      const refreshedCancelledSlot = await studyAreaBookingService.getAvailability(
        cancelledBooking.roomId,
        toUtcIsoString(cancelledBooking.startTimeUtc),
        toUtcIsoString(cancelledBooking.endTimeUtc)
      );
      setAvailability(refreshedCancelledSlot.chairs);

    } catch (error) {
      setBanner({
        type: "error",
        message: error instanceof Error ? error.message : "Could not cancel the booking.",
      });
    } finally {
      setCancellingBookingId(null);
    }
  };

  const handleReportBooking = async (bookingId: number) => {
    try {
      if (reportReason === "other-booking-issue" && !reportDetails.trim()) {
        setBanner({
          type: "error",
          message: "Please add details when reason is Other booking issue.",
        });
        return;
      }

      setReportingBookingId(bookingId);

      const payload: { reason: StudySeatReportReason; details?: string } = {
        reason: reportReason,
      };

      const trimmedDetails = reportDetails.trim();
      if (trimmedDetails) {
        payload.details = trimmedDetails;
      }

      await studyAreaBookingService.reportBooking(bookingId, payload);

      setBanner({
        type: "success",
        message: "Report sent to admin successfully.",
      });

      setSelectedReportBookingId(null);
      setReportDetails("");
      setIsReportDialogOpen(false);

      if (selectedRoom && selectedSlotUtc) {
        const refreshed = await studyAreaBookingService.getAvailability(
          selectedRoom.id,
          selectedSlotUtc.startUtc,
          selectedSlotUtc.endUtc
        );
        setAvailability(refreshed.chairs);
      }
    } catch (error) {
      setBanner({
        type: "error",
        message: error instanceof Error ? error.message : "Could not send report.",
      });
    } finally {
      setReportingBookingId(null);
    }
  };

  const handleChairClick = (chair: StudyAreaChairAvailability) => {
    if (chair.status === "available") {
      setSelectedChairId(chair.chairId);
      return;
    }

    if ((chair.status === "booked" || chair.status === "in-use") && typeof chair.bookingId === "number") {
      if (myBookingIds.has(chair.bookingId)) {
        setBanner({
          type: "error",
          message: "You cannot report your own booking. Use cancel instead.",
        });
        return;
      }

      setSelectedChairId("");
      setSelectedReportBookingId(chair.bookingId);
      setIsReportDialogOpen(true);
      setBanner({
        type: "success",
        message: `Selected ${chair.label} for reporting. Choose reason and click Report.`,
      });
    }
  };

  const openBookingDialog = (roomId: number) => {
    setSelectedRoomId(roomId);
    setSelectedChairId("");
    setSelectedDate(getTodayString());
    setSelectedTimeSlot("");
    setIsBookingDialogOpen(true);
  };

  const selectedRoomCards = rooms.map((room) => ({
    ...room,
    helperText: `${room.chairCount} chairs · Booking window ${formatRoomWindow(room.availableFromMinutes, room.availableToMinutes)}`,
  }));

  const bookingStepDone = {
    slot: Boolean(selectedSlotUtc),
    chair: Boolean(selectedChair),
  };

  return (
    <section id="study-place-booking" className="py-20 bg-surface">
      <div className="container mx-auto px-4">
        <div className="text-center mb-10">
          <SectionLabel label="Study Area" />
          <SectionHeading>Book A Chair In Study Rooms</SectionHeading>
          <p className="text-muted-foreground mt-3 max-w-2xl mx-auto text-sm">
            Admin-created study rooms are shown here. Pick date and time, choose a chair, and send your booking request for admin approval.
          </p>
        </div>

        {banner && (!isBookingDialogOpen || banner.type === "success") && (
          <div
            className={cn(
              "mb-6 rounded-xl border px-4 py-3 text-sm",
              banner.type === "success"
                ? "border-green-500/30 bg-green-500/10 text-green-700"
                : "border-red-500/30 bg-red-500/10 text-red-700"
            )}
          >
            {banner.message}
          </div>
        )}

        {loadingRooms ? (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6" aria-label="Loading study rooms">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={`study-room-skeleton-${index}`} className="rounded-2xl border border-border bg-card p-5 shadow-card">
                <div className="space-y-2">
                  <Skeleton className="h-6 w-1/2" />
                  <Skeleton className="h-4 w-4/5" />
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-surface px-3 py-3 space-y-2">
                    <Skeleton className="h-3 w-14" />
                    <Skeleton className="h-6 w-10" />
                  </div>
                  <div className="rounded-xl bg-surface px-3 py-3 space-y-2">
                    <Skeleton className="h-3 w-14" />
                    <Skeleton className="h-6 w-10" />
                  </div>
                </div>

                <div className="mt-4 rounded-xl border border-border bg-background p-4 space-y-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-4/5" />
                </div>

                <Skeleton className="mt-5 h-11 w-full rounded-lg" />
              </div>
            ))}
          </div>
        ) : rooms.length === 0 ? (
          <div className="rounded-2xl p-8 bg-card border border-border shadow-card text-center">
            <p className="text-foreground font-semibold">No study rooms available yet.</p>
            <p className="text-muted-foreground text-sm mt-2">Admins can create rooms in Study Area Creator and activate them.</p>
          </div>
        ) : (
          <>
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
              {selectedRoomCards.map((room, index) => (
                <motion.div
                  key={room.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.06 }}
                  className="rounded-2xl border border-border bg-card p-5 shadow-card hover:shadow-card-hover transition-all"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold text-foreground">{room.name}</h3>
                      <p className="text-sm text-muted-foreground mt-1">{room.helperText}</p>
                    </div>
                    <div className="rounded-full bg-green-500/10 px-3 py-1 text-xs font-semibold text-green-700">
                      Available
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-surface px-3 py-3">
                      <p className="text-xs text-muted-foreground">Chairs</p>
                      <p className="text-lg font-bold text-foreground">{room.chairCount}</p>
                    </div>
                    <div className="rounded-xl bg-surface px-3 py-3">
                      <p className="text-xs text-muted-foreground">Tables</p>
                      <p className="text-lg font-bold text-foreground">{room.tableCount}</p>
                    </div>
                  </div>

                  <div className="mt-4 rounded-xl border border-border bg-gradient-to-br from-primary/10 via-background to-emerald-50 p-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <Users className="h-4 w-4 text-primary" />
                      Choose this room first
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      After you click book, a popup will open to choose date, time, and chair.
                    </p>
                  </div>

                  <Button className="mt-5 w-full" size="lg" onClick={() => openBookingDialog(room.id)}>
                    Book This Room
                  </Button>
                </motion.div>
              ))}
            </div>

            <Dialog open={isBookingDialogOpen} onOpenChange={setIsBookingDialogOpen}>
              <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto p-0">
                <div className="grid lg:grid-cols-[320px_minmax(0,1fr)]">
                  <div className="border-b lg:border-b-0 lg:border-r border-border bg-surface/70 p-6 space-y-5">
                    {banner && isBookingDialogOpen && banner.type === "error" && (
                      <div
                        className={cn(
                          "rounded-xl border px-4 py-3 text-sm",
                          "border-red-500/30 bg-red-500/10 text-red-700"
                        )}
                      >
                        {banner.message}
                      </div>
                    )}

                    <DialogHeader className="text-left">
                      <DialogTitle className="flex items-center gap-2 text-xl">
                        <MapPin className="h-5 w-5 text-primary" />
                        {selectedRoom?.name ?? "Study Room"}
                      </DialogTitle>
                      <DialogDescription>
                        First choose your date and time, then click a visible chair to book it.
                      </DialogDescription>
                    </DialogHeader>

                    <div className="rounded-xl border border-border bg-background px-3 py-3">
                      <p className="text-xs font-semibold text-foreground mb-2">Quick Steps</p>
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between rounded-md bg-slate-50 px-2 py-1.5">
                          <span className="text-slate-700">1. Select date and time</span>
                          {bookingStepDone.slot && <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />}
                        </div>
                        <div className="flex items-center justify-between rounded-md bg-slate-50 px-2 py-1.5">
                          <span className="text-slate-700">2. Click one green chair</span>
                          {bookingStepDone.chair && <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />}
                        </div>
                        <div className="flex items-center justify-between rounded-md bg-slate-50 px-2 py-1.5">
                          <span className="text-slate-700">3. Press Book button</span>
                          {bookingStepDone.slot && bookingStepDone.chair && <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground mb-2 block">Date</label>
                      <input
                        type="date"
                        min={getTodayString()}
                        value={selectedDate}
                        onChange={(event) => setSelectedDate(event.target.value)}
                        className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground"
                      />
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground mb-2 block">Time</label>
                      <select
                        value={selectedTimeSlot}
                        onChange={(event) => setSelectedTimeSlot(event.target.value)}
                        disabled={availableTimeSlots.length === 0}
                        className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground"
                      >
                        {availableTimeSlots.length === 0 ? (
                          <option value="">No valid future slots for this date</option>
                        ) : (
                          availableTimeSlots.map((slot) => (
                            <option key={slot.value} value={slot.value}>{slot.label}</option>
                          ))
                        )}
                      </select>
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        Room open hours: {selectedRoom ? formatRoomWindow(selectedRoom.availableFromMinutes, selectedRoom.availableToMinutes) : "-"}
                      </p>
                    </div>

                    <div className="rounded-xl bg-background border border-border p-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-2 text-foreground font-semibold mb-2">
                        <CalendarClock className="h-4 w-4 text-primary" />
                        Selected Slot
                      </div>
                      {selectedSlotUtc ? (
                        <p>{formatUtcDateTime(selectedSlotUtc.startUtc)} - {formatUtcTimeOnly(selectedSlotUtc.endUtc)}</p>
                      ) : (
                        <p>Please choose a valid future date and time.</p>
                      )}
                    </div>

                    {isStudentUser && (
                      <div className="rounded-xl border border-border bg-background p-4 text-sm">
                        <div className="flex items-center justify-between gap-3">
                          <h4 className="font-semibold text-foreground">Your Booking In This Slot</h4>
                          {loadingMyBookings && <Skeleton className="h-4 w-20 rounded-full" />}
                        </div>

                        {existingMyBooking ? (
                          <div className="mt-2 space-y-2">
                            <p className="text-muted-foreground">
                              {existingMyBooking.roomName} - {existingMyBooking.chairLabel}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatUtcDateTime(existingMyBooking.startTimeUtc)} - {formatUtcTimeOnly(existingMyBooking.endTimeUtc)}
                            </p>
                            <p className="text-xs text-amber-700">{overlapBookingMessage}</p>
                          </div>
                        ) : (
                          <p className="mt-2 text-muted-foreground">No overlapping booking found for this selected slot.</p>
                        )}
                      </div>
                    )}

                    {isStudentUser && (
                      <div className="rounded-xl border border-border bg-background p-4 text-sm">
                        <div className="flex items-center justify-between gap-3">
                          <h4 className="font-semibold text-foreground">Cancel My Booking</h4>
                          {loadingMyBookings && <Skeleton className="h-4 w-20 rounded-full" />}
                        </div>

                        <div className="mt-2 space-y-2">
                          {myBookings.filter((item) => item.status === "confirmed" || item.status === "pending").slice(0, 5).map((booking) => (
                            <div key={booking.id} className="rounded-lg border border-border p-2">
                              <p className="text-xs text-foreground font-semibold">{booking.roomName} - {booking.chairLabel}</p>
                              <p className="text-[11px] mt-0.5">
                                <span className={cn(
                                  "inline-flex rounded-full px-2 py-0.5 font-semibold",
                                  booking.status === "pending" ? "bg-amber-500/10 text-amber-700" : "bg-green-500/10 text-green-700"
                                )}>
                                  {booking.status === "pending" ? "Pending" : "Confirmed"}
                                </span>
                              </p>
                              <p className="text-[11px] text-muted-foreground mt-0.5">
                                {formatUtcDateTime(booking.startTimeUtc)} - {formatUtcTimeOnly(booking.endTimeUtc)}
                              </p>
                              <Button
                                onClick={() => {
                                  void (async () => {
                                    try {
                                      setCancellingBookingId(booking.id);
                                      const cancelled = await studyAreaBookingService.cancelMyBooking(booking.id);
                                      const refreshedBookings = await studyAreaBookingService.getMyBookings();
                                      setMyBookings(refreshedBookings);
                                      setBanner({ type: "success", message: `Booking for ${cancelled.chairLabel} has been cancelled.` });

                                      const cancelledStart = new Date(cancelled.startTimeUtc);
                                      const cancelledEnd = new Date(cancelled.endTimeUtc);
                                      const cancelledDate = toUtcDateInputValue(cancelledStart);
                                      const cancelledSlot = `${toUtcTimeInputValue(cancelledStart)}-${toUtcTimeInputValue(cancelledEnd)}`;

                                      setSelectedRoomId(cancelled.roomId);
                                      setSelectedDate(cancelledDate);
                                      setSelectedTimeSlot(cancelledSlot);
                                      setSelectedChairId("");

                                      const refreshedCancelledSlot = await studyAreaBookingService.getAvailability(
                                        cancelled.roomId,
                                        toUtcIsoString(cancelled.startTimeUtc),
                                        toUtcIsoString(cancelled.endTimeUtc)
                                      );
                                      setAvailability(refreshedCancelledSlot.chairs);

                                    } catch (error) {
                                      setBanner({ type: "error", message: error instanceof Error ? error.message : "Could not cancel booking." });
                                    } finally {
                                      setCancellingBookingId(null);
                                    }
                                  })();
                                }}
                                disabled={cancellingBookingId === booking.id}
                                size="sm"
                                variant="outline"
                                className="mt-2"
                              >
                                {cancellingBookingId === booking.id ? "Cancelling..." : "Cancel Request"}
                              </Button>
                            </div>
                          ))}

                          {myBookings.filter((item) => item.status === "confirmed" || item.status === "pending").length === 0 && !loadingMyBookings && (
                            <p className="text-xs text-muted-foreground">No pending or confirmed bookings to cancel.</p>
                          )}
                        </div>
                      </div>
                    )}

                    {isStudentUser && (
                      <div className="rounded-xl border border-border bg-background p-4 text-sm">
                        <h4 className="font-semibold text-foreground">Report Occupied Chair</h4>
                        <p className="text-[11px] text-muted-foreground mt-1">
                          Click a booked or in-use chair on the floor plan to open the report popup.
                        </p>
                        {!isSelectedSlotActiveNow && (
                          <p className="text-[11px] text-amber-700 mt-2">
                            Reporting is available only while the selected time slot is currently active.
                          </p>
                        )}
                        {reportableBookings.length === 0 && (
                          <p className="text-[11px] text-muted-foreground mt-2">
                            No other users' occupied chairs in this slot.
                          </p>
                        )}
                      </div>
                    )}

                    <div className="rounded-xl bg-background border border-border p-4">
                      <h4 className="text-sm font-semibold text-foreground mb-3">Chair Color Guide</h4>
                      <div className="space-y-2">
                        <div className="flex items-start gap-2 text-xs">
                          <span className="w-3 h-3 rounded-full mt-0.5 bg-green-500" />
                          <div>
                            <p className="font-semibold text-foreground">Available</p>
                            <p className="text-muted-foreground">Free for the selected time — click to select.</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2 text-xs">
                          <span className="w-3 h-3 rounded-full mt-0.5 bg-red-500" />
                          <div>
                            <p className="font-semibold text-foreground">Booked</p>
                            <p className="text-muted-foreground">Reserved by another user for the selected time slot.</p>
                          </div>
                        </div>
                        <div className="flex items-start gap-2 text-xs">
                          <span className="w-3 h-3 rounded-full mt-0.5 bg-red-800" />
                          <div>
                            <p className="font-semibold text-foreground">In Use</p>
                            <p className="text-muted-foreground">Currently occupied right now.</p>
                          </div>
                        </div>
                      </div>
                    </div>

                    {!isAuthenticated ? (
                      <div className="rounded-lg border border-border bg-background px-4 py-3 text-sm text-muted-foreground flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2"><LogIn className="w-4 h-4" /> Login as student to book.</span>
                        <Button size="sm" asChild>
                          <Link to="/login">Login</Link>
                        </Button>
                      </div>
                    ) : (
                      <div className="rounded-lg border border-border bg-background px-4 py-3 text-sm text-muted-foreground">
                        {selectedChair ? (
                          <p>
                            Selected chair: <span className="font-semibold text-foreground">{selectedChair.label}</span>
                          </p>
                        ) : (
                          <p>Select a green chair from the room map.</p>
                        )}
                      </div>
                    )}

                    {isAuthenticated && !isStudentUser && (
                      <p className="text-xs text-red-600">Your account is not a student account, so booking is disabled.</p>
                    )}
                  </div>

                  <div className="p-6 flex flex-col gap-4">
                    <div>
                      <h3 className="text-base font-semibold text-foreground">{selectedRoom?.name} — Floor Plan</h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Click a <span className="font-semibold text-green-700">green chair</span> to select it, then press the Book button.
                      </p>
                    </div>

                    {loadingAvailability ? (
                      <div className="space-y-3 py-2" aria-label="Loading chair availability">
                        <div className="rounded-2xl border border-border bg-background p-4">
                          <Skeleton className="h-[420px] w-full rounded-xl" />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Skeleton className="h-5 w-28 rounded-full" />
                          <Skeleton className="h-5 w-24 rounded-full" />
                          <Skeleton className="h-5 w-24 rounded-full" />
                          <Skeleton className="h-5 w-28 rounded-full" />
                        </div>
                        <Skeleton className="h-12 w-full rounded-xl" />
                      </div>
                    ) : displayChairs.length === 0 ? (
                      <div className="flex items-center justify-center text-sm text-muted-foreground py-20">
                        No chair layout available for this room.
                      </div>
                    ) : selectedRoom ? (
                      <RoomBookingCanvas
                        room={selectedRoom}
                        chairs={displayChairs}
                        selectedChairId={selectedChairId}
                        onChairClick={handleChairClick}
                      />
                    ) : null}

                    <div className="rounded-xl border border-border bg-background p-3">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                        <div className="text-sm text-muted-foreground">
                          {existingMyBooking ? (
                            <span>
                              This slot is already booked by you.
                            </span>
                          ) : selectedChair ? (
                            <span>
                              Selected: <span className="font-semibold text-foreground">{selectedChair.label}</span>
                              <span className="ml-2 text-xs text-green-700 bg-green-50 rounded-full px-2 py-0.5">Ready to book</span>
                            </span>
                          ) : availableTimeSlots.length === 0 ? (
                            <span>No future booking slots are available for this date.</span>
                          ) : (
                            <span>Click a green chair above to select a seat.</span>
                          )}
                        </div>
                        {isAuthenticated && (
                          <Button
                            onClick={existingMyBooking ? handleCancelOverlappingBooking : handleBook}
                            disabled={existingMyBooking
                              ? cancellingBookingId === existingMyBooking.id
                              : !selectedChair || !isStudentUser || isBooking || !selectedSlotUtc}
                            size="default"
                            className="sm:min-w-[180px]"
                          >
                            {existingMyBooking
                              ? (cancellingBookingId === existingMyBooking.id ? "Cancelling..." : "Cancel Existing Booking")
                              : (isBooking ? "Booking..." : selectedChair ? `Book ${selectedChair.label}` : "Select a Chair")}
                          </Button>
                        )}
                        {!isAuthenticated && (
                          <Button size="sm" variant="outline" asChild>
                            <Link to="/login">Log in to book</Link>
                          </Button>
                        )}
                      </div>
                      {isAuthenticated && !isStudentUser && (
                        <p className="mt-2 text-xs text-red-600">Your account type cannot make bookings.</p>
                      )}
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>

            <Dialog open={isReportDialogOpen} onOpenChange={setIsReportDialogOpen}>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Report Occupied Chair</DialogTitle>
                  <DialogDescription>
                    {selectedReportBooking
                      ? `Reporting ${selectedReportBooking.chairLabel}.`
                      : "Select an occupied chair from map first."}
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Reason</label>
                    <select
                      value={reportReason}
                      onChange={(event) => setReportReason(event.target.value as StudySeatReportReason)}
                      className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground"
                    >
                      <option value="user-not-present">User not present</option>
                      <option value="user-disruptive">User disruptive</option>
                      <option value="other-booking-issue">Other booking issue</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-foreground mb-1 block">Details (optional)</label>
                    <textarea
                      value={reportDetails}
                      onChange={(event) => setReportDetails(event.target.value)}
                      rows={3}
                      className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground"
                      placeholder="Add short details"
                    />
                  </div>

                  {!isSelectedSlotActiveNow && (
                    <p className="text-xs text-amber-700">
                      This report can only be sent while the selected slot is active right now.
                    </p>
                  )}

                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      onClick={() => setIsReportDialogOpen(false)}
                    >
                      Close
                    </Button>
                    <Button
                      onClick={() => {
                        if (selectedReportBooking) {
                          void handleReportBooking(selectedReportBooking.bookingId);
                        }
                      }}
                      disabled={!selectedReportBooking || !isSelectedSlotActiveNow || reportingBookingId === selectedReportBooking?.bookingId}
                    >
                      {selectedReportBooking && reportingBookingId === selectedReportBooking.bookingId ? "Reporting..." : "Send Report"}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </>
        )}
      </div>
    </section>
  );
};

export default StudyPlaceBooking;
