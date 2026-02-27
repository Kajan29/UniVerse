import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, BookOpen, Users, Clock, Wifi, Coffee, Monitor } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { SectionLabel, SectionHeading } from "@/components/landing/SectionComponents";

const studySpaces = [
  { id: "main-library", name: "Main Library", icon: BookOpen, capacity: 120, available: 34, amenities: ["Wi-Fi", "Power Outlets", "Silent Zone"] },
  { id: "collab-hub", name: "Collaboration Hub", icon: Users, capacity: 40, available: 12, amenities: ["Wi-Fi", "Whiteboards", "Group Tables"] },
  { id: "digital-lab", name: "Digital Lab", icon: Monitor, capacity: 60, available: 8, amenities: ["Wi-Fi", "Computers", "Printing"] },
  { id: "cafe-study", name: "Café Study Lounge", icon: Coffee, capacity: 30, available: 18, amenities: ["Wi-Fi", "Beverages", "Casual Seating"] },
];

const timeSlots = [
  "8:00 AM - 10:00 AM",
  "10:00 AM - 12:00 PM",
  "12:00 PM - 2:00 PM",
  "2:00 PM - 4:00 PM",
  "4:00 PM - 6:00 PM",
  "6:00 PM - 8:00 PM",
];

const StudyPlaceBooking = () => {
  const [date, setDate] = useState<Date>();
  const [selectedSpace, setSelectedSpace] = useState<string>("");
  const [selectedTime, setSelectedTime] = useState<string>("");
  const [seats, setSeats] = useState(1);
  const [booked, setBooked] = useState(false);

  const handleBook = () => {
    if (date && selectedSpace && selectedTime) {
      setBooked(true);
      setTimeout(() => setBooked(false), 3000);
    }
  };

  const selectedSpaceData = studySpaces.find(s => s.id === selectedSpace);

  return (
    <section className="py-20 bg-surface">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <SectionLabel label="Study Spaces" />
          <SectionHeading>Book Your Study Place</SectionHeading>
          <p className="text-muted-foreground mt-3 max-w-lg mx-auto text-sm">
            Reserve your preferred study space on campus. Choose from quiet libraries, collaboration hubs, and more.
          </p>
        </div>

        {/* Study Space Cards */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-12">
          {studySpaces.map((space, i) => (
            <motion.div
              key={space.id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              onClick={() => setSelectedSpace(space.id)}
              className={cn(
                "bg-card rounded-xl p-5 cursor-pointer transition-all hover:-translate-y-1",
                selectedSpace === space.id
                  ? "ring-2 ring-primary shadow-card-hover"
                  : "shadow-card hover:shadow-card-hover"
              )}
            >
              <div className={cn(
                "w-12 h-12 rounded-xl flex items-center justify-center mb-3 transition-colors",
                selectedSpace === space.id ? "bg-primary text-primary-foreground" : "bg-primary/10 text-primary"
              )}>
                <space.icon className="h-6 w-6" />
              </div>
              <h4 className="font-semibold text-foreground text-sm font-sans">{space.name}</h4>
              <div className="flex items-center gap-2 mt-2">
                <span className={cn(
                  "text-xs font-bold px-2 py-0.5 rounded-full",
                  space.available > 10 ? "bg-success/10 text-success" : "bg-accent/10 text-accent"
                )}>
                  {space.available} seats free
                </span>
                <span className="text-xs text-muted-foreground">/ {space.capacity}</span>
              </div>
              <div className="flex flex-wrap gap-1 mt-3">
                {space.amenities.map((a) => (
                  <span key={a} className="text-[10px] bg-surface text-muted-foreground px-2 py-0.5 rounded-full">{a}</span>
                ))}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Booking Form */}
        <motion.div
          className="bg-card rounded-2xl p-8 shadow-card max-w-3xl mx-auto"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          {booked ? (
            <motion.div
              className="text-center py-8"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring" }}
            >
              <div className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">✅</span>
              </div>
              <h3 className="text-xl font-bold font-display text-foreground mb-2">Booking Confirmed!</h3>
              <p className="text-muted-foreground text-sm">
                {selectedSpaceData?.name} · {date && format(date, "PPP")} · {selectedTime}
              </p>
              <p className="text-muted-foreground text-xs mt-1">{seats} seat(s) reserved</p>
            </motion.div>
          ) : (
            <>
              <h3 className="text-lg font-bold font-display text-foreground mb-6 flex items-center gap-2">
                <Clock className="h-5 w-5 text-primary" /> Reserve Your Spot
              </h3>
              <div className="grid md:grid-cols-2 gap-5">
                {/* Date Picker */}
                <div>
                  <label className="text-xs font-semibold text-foreground mb-2 block">Select Date</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !date && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? format(date, "PPP") : "Pick a date"}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={date}
                        onSelect={setDate}
                        disabled={(d) => d < new Date()}
                        initialFocus
                        className={cn("p-3 pointer-events-auto")}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Study Space Selector */}
                <div>
                  <label className="text-xs font-semibold text-foreground mb-2 block">Study Space</label>
                  <select
                    value={selectedSpace}
                    onChange={(e) => setSelectedSpace(e.target.value)}
                    className="w-full bg-surface border border-border rounded-lg px-4 py-2.5 text-sm text-foreground"
                  >
                    <option value="">Select a space</option>
                    {studySpaces.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.available} available)</option>
                    ))}
                  </select>
                </div>

                {/* Time Slot */}
                <div>
                  <label className="text-xs font-semibold text-foreground mb-2 block">Time Slot</label>
                  <select
                    value={selectedTime}
                    onChange={(e) => setSelectedTime(e.target.value)}
                    className="w-full bg-surface border border-border rounded-lg px-4 py-2.5 text-sm text-foreground"
                  >
                    <option value="">Select time</option>
                    {timeSlots.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>

                {/* Number of Seats */}
                <div>
                  <label className="text-xs font-semibold text-foreground mb-2 block">Number of Seats</label>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setSeats(Math.max(1, seats - 1))}
                      className="w-10 h-10 rounded-lg bg-surface border border-border text-foreground font-bold hover:bg-primary/10 transition-colors"
                    >
                      -
                    </button>
                    <span className="text-lg font-bold text-foreground w-8 text-center">{seats}</span>
                    <button
                      onClick={() => setSeats(Math.min(selectedSpaceData?.available || 10, seats + 1))}
                      className="w-10 h-10 rounded-lg bg-surface border border-border text-foreground font-bold hover:bg-primary/10 transition-colors"
                    >
                      +
                    </button>
                    {selectedSpaceData && (
                      <span className="text-xs text-muted-foreground ml-2">
                        max {selectedSpaceData.available}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Amenities preview */}
              {selectedSpaceData && (
                <motion.div
                  className="mt-5 bg-surface rounded-lg p-4 flex items-center gap-4"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  transition={{ duration: 0.3 }}
                >
                  <Wifi className="h-4 w-4 text-primary flex-shrink-0" />
                  <div className="text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{selectedSpaceData.name}</span> includes:{" "}
                    {selectedSpaceData.amenities.join(" · ")}
                  </div>
                </motion.div>
              )}

              <Button
                onClick={handleBook}
                disabled={!date || !selectedSpace || !selectedTime}
                className="w-full mt-6"
                size="lg"
              >
                Confirm Booking →
              </Button>
            </>
          )}
        </motion.div>
      </div>
    </section>
  );
};

export default StudyPlaceBooking;
