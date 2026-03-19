import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Menu, X, GraduationCap, User, LayoutDashboard, Bell } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { studyAreaBookingService } from "@/services/studyAreaBookingService";
import { bookingNotificationService, type BookingNotificationItem } from "@/services/bookingNotificationService";

const navLinks = [
  { label: "Home", path: "/" },
  { label: "Sports", path: "/sports" },
  { label: "Gallery", path: "/gallery" },
  { label: "Events", path: "/events" },
  { label: "About", path: "/about" },
  { label: "Contact", path: "/contact" },
];

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notifications, setNotifications] = useState<BookingNotificationItem[]>([]);
  const location = useLocation();
  const navigate = useNavigate();
  const { isAuthenticated, user, isAdmin, hasAnyClubMembership, getClubMemberships } = useAuth();
  const desktopNotificationRef = useRef<HTMLDivElement | null>(null);
  const mobileNotificationRef = useRef<HTMLDivElement | null>(null);

  // Get the dashboard link based on user type and club memberships
  const getDashboardLink = () => {
    if (isAdmin()) return "/admin/dashboard";
    // All authenticated users get the main dashboard
    return "/dashboard";
  };

  const dashboardLink = getDashboardLink();

  const userId = user?.id ?? 0;

  const refreshNotifications = useMemo(() => {
    return () => {
      if (!isAuthenticated || !userId) {
        setNotifications([]);
        return;
      }

      setNotifications(bookingNotificationService.getForUser(userId));
    };
  }, [isAuthenticated, userId]);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  useEffect(() => {
    if (!isAuthenticated || !userId) {
      return;
    }

    const eventName = bookingNotificationService.changeEventName;
    const handleChange = () => refreshNotifications();

    window.addEventListener(eventName, handleChange);
    return () => window.removeEventListener(eventName, handleChange);
  }, [isAuthenticated, refreshNotifications, userId]);

  useEffect(() => {
    if (!isAuthenticated || !userId) {
      return;
    }

    let cancelled = false;

    const checkUpcomingBookings = async () => {
      try {
        const bookings = await studyAreaBookingService.getMyBookings();
        bookings.forEach((booking) => {
          bookingNotificationService.addReminderIfDue(userId, booking);
        });

        if (!cancelled) {
          refreshNotifications();
        }
      } catch {
        // Keep navbar stable even if reminders cannot be refreshed.
      }
    };

    void checkUpcomingBookings();
    const interval = window.setInterval(() => {
      void checkUpcomingBookings();
    }, 60 * 1000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [isAuthenticated, refreshNotifications, userId]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!notificationOpen) {
        return;
      }

      const target = event.target as Node;
      const clickedDesktop = desktopNotificationRef.current?.contains(target) ?? false;
      const clickedMobile = mobileNotificationRef.current?.contains(target) ?? false;

      if (!clickedDesktop && !clickedMobile) {
        setNotificationOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [notificationOpen]);

  const unreadCount = notifications.filter((item) => !item.read).length;

  const formatNotificationTime = (isoDate: string): string => {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) {
      return "";
    }

    return date.toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const handleMarkAllRead = () => {
    if (!userId) {
      return;
    }

    bookingNotificationService.markAllAsRead(userId);
  };

  const handleClearAll = () => {
    if (!userId) {
      return;
    }

    bookingNotificationService.clearForUser(userId);
  };

  const handleNotificationClick = (item: BookingNotificationItem) => {
    if (!userId) {
      return;
    }

    bookingNotificationService.markAsRead(userId, item.id);
    setNotificationOpen(false);
    navigate(item.targetUrl || "/#study-place-booking");
  };

  const renderNotificationDropdown = () => (
    <>
      {notificationOpen && (
        <div className="absolute right-0 mt-2 w-[340px] rounded-xl border border-border bg-card shadow-card-hover">
          <div className="flex items-center justify-between border-b border-border px-3 py-2">
            <p className="text-sm font-semibold text-foreground">Booking Notifications</p>
            <p className="text-xs text-muted-foreground">{notifications.length}</p>
          </div>

          <div className="max-h-72 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-3 py-5 text-center text-sm text-muted-foreground">No notifications yet.</p>
            ) : (
              notifications.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNotificationClick(item)}
                  className={`border-b border-border/60 px-3 py-2 last:border-b-0 ${item.read ? "bg-card" : "bg-primary/5"}`}
                >
                  <p className="text-sm font-semibold text-foreground">{item.title}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.message}</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">{formatNotificationTime(item.createdAt)}</p>
                </button>
              ))
            )}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border px-3 py-2">
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="rounded-md border border-border px-2 py-1 text-xs text-muted-foreground hover:bg-muted"
            >
              Mark all read
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              className="rounded-md border border-border px-2 py-1 text-xs text-muted-foreground hover:bg-muted"
            >
              Clear all
            </button>
          </div>
        </div>
      )}
    </>
  );

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-navy">
      <div className="container mx-auto flex items-center h-16 px-4">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <GraduationCap className="h-7 w-7 text-primary" />
          <span className="text-xl font-bold text-navy-foreground font-display">
            <span className="text-primary">U</span>NIVERSE
          </span>
        </Link>

        {/* Desktop Nav - Centered */}
        <div className="hidden lg:flex items-center justify-center flex-1 gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.path}
              to={link.path}
              className={`relative px-4 py-2 text-sm font-semibold text-navy-foreground transition-colors hover:text-primary
                ${location.pathname === link.path ? "text-primary" : ""}
                after:content-[''] after:absolute after:bottom-0 after:left-1/2 after:-translate-x-1/2
                after:h-0.5 after:bg-primary after:transition-all after:duration-300
                ${location.pathname === link.path ? "after:w-3/4" : "after:w-0 hover:after:w-3/4"}
              `}
            >
              {link.label}
            </Link>
          ))}
        </div>

        {/* Auth Buttons */}
        <div className="hidden lg:flex items-center gap-2 shrink-0">
          {isAuthenticated ? (
            <>
              <div className="relative" ref={desktopNotificationRef}>
                <button
                  type="button"
                  onClick={() => setNotificationOpen((prev) => !prev)}
                  className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-primary/40 text-navy-foreground hover:bg-primary/10"
                  aria-label="Open booking notifications"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>
                {renderNotificationDropdown()}
              </div>

              <Button variant="outline" size="sm" asChild className="border-primary/50 text-primary hover:bg-primary/10">
                <Link to={dashboardLink} className="flex items-center gap-2">
                  <LayoutDashboard className="h-4 w-4" />
                  {isAdmin() ? 'Admin' : hasAnyClubMembership() ? `Dashboard (${getClubMemberships().length})` : 'Dashboard'}
                </Link>
              </Button>
              <Button variant="navSolid" size="sm" asChild>
                <Link to="/profile" className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  {user?.firstName || "Profile"}
                </Link>
              </Button>
            </>
          ) : (
            <Button variant="navSolid" size="sm" asChild>
              <Link to="/login">Login</Link>
            </Button>
          )}
        </div>

        {/* Mobile Notification + Toggle */}
        <div className="ml-auto flex items-center gap-2 lg:hidden">
          {isAuthenticated && (
            <div className="relative" ref={mobileNotificationRef}>
              <button
                type="button"
                onClick={() => setNotificationOpen((prev) => !prev)}
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-full border border-primary/40 text-navy-foreground hover:bg-primary/10"
                aria-label="Open booking notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
              </button>
              {renderNotificationDropdown()}
            </div>
          )}

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="text-navy-foreground p-2"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-navy border-t border-navy-foreground/10 animate-[fade-in_0.2s_ease-out]">
          <div className="flex flex-col p-4 gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                onClick={() => setMobileOpen(false)}
                className={`px-4 py-3 rounded-lg text-sm font-semibold transition-colors
                  ${location.pathname === link.path ? "bg-primary/10 text-primary" : "text-navy-foreground hover:bg-navy-foreground/5"}
                `}
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-4 pt-4 border-t border-navy-foreground/10 space-y-2">
              {isAuthenticated ? (
                <>
                  <Button variant="outline" size="sm" className="w-full border-primary/50 text-primary" asChild>
                    <Link to={dashboardLink} onClick={() => setMobileOpen(false)} className="flex items-center gap-2 justify-center">
                      <LayoutDashboard className="h-4 w-4" />
                      {isAdmin() ? 'Admin Dashboard' : hasAnyClubMembership() ? `Dashboard (${getClubMemberships().length} clubs)` : 'Dashboard'}
                    </Link>
                  </Button>
                  <Button variant="navSolid" size="sm" className="w-full" asChild>
                    <Link to="/profile" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 justify-center">
                      <User className="h-4 w-4" />
                      {user?.firstName || "Profile"}
                    </Link>
                  </Button>
                </>
              ) : (
                <Button variant="navSolid" size="sm" className="w-full" asChild>
                  <Link to="/login">Login</Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
