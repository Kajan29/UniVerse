import { CheckCircle2, XCircle, Clock, User, Calendar } from "lucide-react";

const bookings = [
  { id: "BK001", venue: "Sports Hall A", user: "Alice Johnson", date: "Feb 22", time: "10:00–12:00", status: "Confirmed", purpose: "Football Training" },
  { id: "BK002", venue: "Conference Room 1", user: "Dr. Smith", date: "Feb 23", time: "2:00–4:00", status: "Pending", purpose: "Faculty Meeting" },
  { id: "BK003", venue: "Auditorium B", user: "Media Club", date: "Feb 24", time: "9:00–5:00", status: "Confirmed", purpose: "Media Showcase Setup" },
  { id: "BK004", venue: "Lab 3B", user: "Prof. Chen", date: "Feb 25", time: "8:00–10:00", status: "Cancelled", purpose: "Lab Session" },
  { id: "BK005", venue: "Swimming Pool", user: "Swimming Club", date: "Feb 26", time: "6:00–8:00", status: "Confirmed", purpose: "Practice Session" },
];

const statusStyle: Record<string, { className: string; icon: React.ElementType }> = {
  Confirmed: { className: "bg-green-500/10 text-green-500 border-green-500/20", icon: CheckCircle2 },
  Pending: { className: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20", icon: Clock },
  Cancelled: { className: "bg-red-500/10 text-red-500 border-red-500/20", icon: XCircle },
};

export const BookingsPage = () => (
  <div className="space-y-5">
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Bookings</h1>
        <p className="text-sm mt-0.5 text-muted-foreground">Manage all venue and facility bookings</p>
      </div>
    </div>

    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {[
        { label: "Total Bookings", value: 342, color: "text-primary" },
        { label: "Confirmed", value: 280, color: "text-green-500" },
        { label: "Pending", value: 45, color: "text-yellow-500" },
        { label: "Cancelled", value: 17, color: "text-red-500" },
      ].map(s => (
        <div key={s.label} className="rounded-xl p-4 shadow-card bg-card border border-border">
          <p className="text-xs text-muted-foreground">{s.label}</p>
          <p className={`text-2xl font-bold mt-1 ${s.color}`}>{s.value}</p>
        </div>
      ))}
    </div>

    <div className="rounded-2xl shadow-card bg-card border border-border">
      <div className="p-5 border-b border-border">
        <h3 className="font-semibold text-foreground">Recent Bookings</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-muted">
              {["ID", "Venue", "Booked By", "Date & Time", "Purpose", "Status", "Actions"].map(h => (
                <th key={h} className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider first:pl-5 text-muted-foreground">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bookings.map((b, i) => {
              const { className, icon: Icon } = statusStyle[b.status];
              return (
                <tr key={b.id} className={`transition-colors ${i < bookings.length - 1 ? 'border-b border-border' : ''}`}>
                  <td className="pl-5 pr-4 py-3.5 text-xs font-mono text-muted-foreground">{b.id}</td>
                  <td className="px-4 py-3.5">
                    <p className="text-sm font-medium text-foreground">{b.venue}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5 text-sm text-foreground">
                      <User size={12} className="text-muted-foreground" />
                      {b.user}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-sm whitespace-nowrap text-muted-foreground">
                    <div className="flex items-center gap-1"><Calendar size={11} />{b.date}</div>
                    <div className="flex items-center gap-1 mt-0.5 text-xs"><Clock size={11} />{b.time}</div>
                  </td>
                  <td className="px-4 py-3.5 text-sm text-muted-foreground">{b.purpose}</td>
                  <td className="px-4 py-3.5">
                    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border ${className}`}>
                      <Icon size={11} />{b.status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex gap-1.5">
                      {b.status === "Pending" && (
                        <>
                          <button className="px-2 py-1 rounded-lg bg-green-500/10 hover:bg-green-500 text-green-500 hover:text-white text-xs transition-all">Approve</button>
                          <button className="px-2 py-1 rounded-lg bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white text-xs transition-all">Reject</button>
                        </>
                      )}
                      {b.status !== "Pending" && (
                        <button className="px-2 py-1 rounded-lg text-xs transition-all bg-muted text-muted-foreground">View</button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  </div>
);
