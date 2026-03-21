import { useEffect, useMemo, useState } from "react";
import { Bell, Search, Sun, Moon, ChevronDown, User, Settings, LogOut } from "lucide-react";
import { cn } from "../../../utils/cn";
import { useAuth } from "../../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { supportTicketService } from "@/services/supportTicketService";

interface NavbarProps {
  darkMode: boolean;
  onToggleDark: () => void;
  onNavigate?: (id: string) => void;
}

export const AdminNavbar = ({ darkMode, onToggleDark, onNavigate }: NavbarProps) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [ticketNotifications, setTicketNotifications] = useState<Array<{
    id: number;
    ticketCode: string;
    subject: string;
    requesterName: string;
    createdAtUtc: string;
  }>>([]);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const storageKey = useMemo(() => `admin-ticket-notification-seen-${user?.id ?? "default"}`, [user?.id]);
  const [lastSeenAt, setLastSeenAt] = useState(() => localStorage.getItem(storageKey) || new Date(0).toISOString());

  useEffect(() => {
    const saved = localStorage.getItem(storageKey) || new Date(0).toISOString();
    setLastSeenAt(saved);
  }, [storageKey]);

  useEffect(() => {
    const refreshTicketNotifications = async () => {
      try {
        const latestTickets = await supportTicketService.getAdminTickets({ status: "open" });
        const newest = latestTickets
          .slice(0, 8)
          .map((item) => ({
            id: item.id,
            ticketCode: item.ticketCode,
            subject: item.subject,
            requesterName: item.requesterName,
            createdAtUtc: item.createdAtUtc,
          }));

        setTicketNotifications(newest);
      } catch {
        // Keep navbar resilient even if API briefly fails.
      }
    };

    void refreshTicketNotifications();
    const intervalId = window.setInterval(refreshTicketNotifications, 10000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  const unreadCount = ticketNotifications.filter((item) => new Date(item.createdAtUtc) > new Date(lastSeenAt)).length;

  const notifTypeColor: Record<string, string> = {
    info: "bg-blue-500",
    warning: "bg-yellow-500",
    error: "bg-red-500",
    success: "bg-green-500",
  };

  const markNotificationsRead = () => {
    const nowIso = new Date().toISOString();
    setLastSeenAt(nowIso);
    localStorage.setItem(storageKey, nowIso);
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const userInitials = user?.firstName && user?.lastName 
    ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase()
    : user?.username?.substring(0, 2).toUpperCase() || "AD";

  return (
    <header className={cn(
      "h-16 flex items-center justify-between px-4 md:px-6 gap-4 relative z-40",
      "bg-card border-b border-border"
    )}>
      {/* Search */}
      <div
        className={cn(
          "flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-200",
          "max-w-md w-full bg-muted",
          searchFocused ? "border-primary ring-2 ring-primary/10" : "border-border"
        )}
      >
        <Search size={16} className="flex-shrink-0 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search users, events, bookings..."
          className="bg-transparent border-none outline-none text-sm w-full text-foreground"
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
        />
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-2">
        {/* Dark mode toggle */}
        <button
          onClick={onToggleDark}
          className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 bg-muted text-muted-foreground hover:text-foreground"
          aria-label="Toggle dark mode"
        >
          {darkMode ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              setShowProfile(false);
              if (!showNotifications) {
                markNotificationsRead();
              }
            }}
            className="w-9 h-9 rounded-xl bg-muted hover:bg-muted/80 flex items-center justify-center text-muted-foreground hover:text-foreground transition-all duration-200 relative"
            aria-label="Notifications"
          >
            <Bell size={17} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Notification Dropdown */}
          {showNotifications && (
            <div className="absolute right-0 top-12 w-80 bg-card border border-border rounded-2xl shadow-lg z-50 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                <h3 className="font-semibold text-foreground text-sm">Notifications</h3>
                <span className="text-xs text-muted-foreground">{unreadCount} unread</span>
              </div>
              <div className="max-h-72 overflow-y-auto divide-y divide-border">
                {ticketNotifications.length === 0 && (
                  <div className="p-4 text-sm text-muted-foreground">No new support ticket notifications.</div>
                )}
                {ticketNotifications.map((notif) => {
                  const isUnread = new Date(notif.createdAtUtc) > new Date(lastSeenAt);

                  return (
                  <div
                    key={notif.id}
                    className={cn(
                      "flex gap-3 p-4 hover:bg-muted/50 cursor-pointer transition-colors",
                      isUnread && "bg-primary/5"
                    )}
                    onClick={() => {
                      if (onNavigate) {
                        onNavigate("tickets");
                      }
                      setShowNotifications(false);
                    }}
                  >
                    <div className={cn("w-2 h-2 rounded-full mt-1.5 flex-shrink-0", isUnread ? notifTypeColor.warning : notifTypeColor.info)} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{notif.ticketCode} • New Support Ticket</p>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">{notif.requesterName}: {notif.subject}</p>
                      <p className="text-[10px] text-muted-foreground mt-1">{new Date(notif.createdAtUtc).toLocaleString()}</p>
                    </div>
                  </div>
                );})}
              </div>
              <div className="p-3 border-t border-border">
                <button
                  className="w-full text-center text-xs font-medium text-primary hover:underline"
                  onClick={() => {
                    if (onNavigate) {
                      onNavigate("tickets");
                    }
                    setShowNotifications(false);
                  }}
                >
                  Open Support Tickets
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Profile */}
        <div className="relative">
          <button
            onClick={() => {
              setShowProfile(!showProfile);
              setShowNotifications(false);
            }}
            className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-muted/80 transition-all duration-200 group"
          >
            <div className="w-8 h-8 rounded-xl gradient-primary flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {userInitials}
            </div>
            <div className="hidden md:block text-left">
              <p className="text-sm font-semibold text-foreground leading-none">
                {user?.firstName} {user?.lastName}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{user?.role || "Admin"}</p>
            </div>
            <ChevronDown size={14} className="text-muted-foreground group-hover:text-foreground transition-all duration-200 hidden md:block" />
          </button>

          {/* Profile Dropdown */}
          {showProfile && (
            <div className="absolute right-0 top-12 w-52 bg-card border border-border rounded-2xl shadow-lg z-50 overflow-hidden">
              <div className="p-4 border-b border-border">
                <div className="w-10 h-10 rounded-xl gradient-primary flex items-center justify-center text-white text-sm font-bold mb-2">
                  {userInitials}
                </div>
                <p className="font-semibold text-foreground text-sm">{user?.firstName} {user?.lastName}</p>
                <p className="text-xs text-muted-foreground">{user?.email}</p>
              </div>
              <div className="p-2">
                {[
                  { icon: User, label: "My Profile", action: "profile" },
                  { icon: Settings, label: "Settings", action: "settings" },
                ].map(({ icon: Icon, label, action }) => (
                  <button
                    key={label}
                    onClick={() => {
                      if (onNavigate && action) {
                        onNavigate(action);
                        setShowProfile(false);
                      }
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-foreground hover:bg-muted rounded-xl transition-colors"
                  >
                    <Icon size={15} />
                    {label}
                  </button>
                ))}
                <button 
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-500 hover:bg-red-500/10 rounded-xl transition-colors mt-1"
                >
                  <LogOut size={15} />
                  Logout
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
