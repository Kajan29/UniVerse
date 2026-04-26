import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { Bell, Search, Sun, Moon, ChevronDown, User, Settings, LogOut, Calendar, BookOpen, LifeBuoy, Users, Loader2, X } from "lucide-react";
import { cn } from "../../../utils/cn";
import { useAuth } from "../../../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { supportTicketService } from "@/services/supportTicketService";
import { getSupportTicketCreatedNotificationData, realtimeNotificationService } from "@/services/realtimeNotificationService";
import { adminSearchService, SearchResult } from "@/services/adminSearchService";
import { HeroLayoutApi } from "@/features/hero-builder/services";
import type { HeroNotificationItem } from "@/features/hero-builder/types";
import { useToast } from "@/hooks/use-toast";
import BrandLogo from "../../common/BrandLogo";

interface NavbarProps {
  darkMode: boolean;
  onToggleDark: () => void;
  onNavigate?: (id: string) => void;
}

const searchIcons: Record<string, React.ElementType> = {
  user: Users,
  event: Calendar,
  booking: BookOpen,
  ticket: LifeBuoy,
};

const searchTypeColors: Record<string, string> = {
  user: "bg-blue-500",
  event: "bg-purple-500",
  booking: "bg-green-500",
  ticket: "bg-orange-500",
};

export const AdminNavbar = ({ darkMode, onToggleDark, onNavigate }: NavbarProps) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [ticketNotifications, setTicketNotifications] = useState<Array<{
    id: number;
    ticketCode: string;
    subject: string;
    requesterName: string;
    createdAtUtc: string;
  }>>([]);
  const [heroNotifications, setHeroNotifications] = useState<HeroNotificationItem[]>([]);
  const { user, logout } = useAuth();
  const { toast } = useToast();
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

  useEffect(() => {
    const unsubscribe = realtimeNotificationService.subscribe((notification) => {
      const ticketData = getSupportTicketCreatedNotificationData(notification);
      if (!ticketData) {
        return;
      }

      setTicketNotifications((prev) => {
        const next = [
          {
            id: ticketData.id,
            ticketCode: ticketData.ticketCode,
            subject: ticketData.subject,
            requesterName: ticketData.requesterName || "Student",
            createdAtUtc: ticketData.createdAtUtc,
          },
          ...prev.filter((item) => item.id !== ticketData.id),
        ]
          .sort((left, right) => new Date(right.createdAtUtc).getTime() - new Date(left.createdAtUtc).getTime())
          .slice(0, 8);

        return next;
      });

      toast({
        title: "New support ticket",
        description: `${ticketData.ticketCode} • ${ticketData.subject}`,
      });
    });

    return unsubscribe;
  }, [toast]);

  useEffect(() => {
    const refreshHeroNotifications = async () => {
      try {
        const response = await HeroLayoutApi.getNotifications();
        setHeroNotifications(response.notifications);
      } catch {
        setHeroNotifications([]);
      }
    };

    void refreshHeroNotifications();
    const intervalId = window.setInterval(refreshHeroNotifications, 10000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, []);

  // Handle search with debouncing
  const handleSearch = useCallback(async (query: string) => {
    if (query.trim().length < 2) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }

    setIsSearching(true);
    setShowSearchResults(true);
    
    try {
      const results = await adminSearchService.globalSearch(query);
      setSearchResults(results);
    } catch (error) {
      console.error("Search failed:", error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // Debounced search
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (searchQuery.trim().length >= 2) {
      searchTimeoutRef.current = setTimeout(() => {
        handleSearch(searchQuery);
      }, 300);
    } else {
      setSearchResults([]);
      setShowSearchResults(false);
    }

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery, handleSearch]);

  // Close search results when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearchResults(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearchResultClick = (result: SearchResult) => {
    if (onNavigate) {
      onNavigate(result.route);
    }
    setSearchQuery("");
    setShowSearchResults(false);
  };

  const clearSearch = () => {
    setSearchQuery("");
    setSearchResults([]);
    setShowSearchResults(false);
  };

  const unreadCount =
    ticketNotifications.filter((item) => new Date(item.createdAtUtc) > new Date(lastSeenAt)).length
    + heroNotifications.filter((item) => new Date(item.createdAtUtc) > new Date(lastSeenAt)).length;

  const notifTypeColor: Record<string, string> = {
    info: "bg-blue-500",
    warning: "bg-yellow-500",
    error: "bg-red-500",
    success: "bg-green-500",
  };

  const heroTypeColor = (type: string) => {
    if (type.includes("pending")) return notifTypeColor.warning;
    if (type.includes("approved") || type.includes("live")) return notifTypeColor.success;
    if (type.includes("rejected")) return notifTypeColor.error;
    return notifTypeColor.info;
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
      <BrandLogo
        to="/admin/dashboard"
        compact
        className="hidden xl:flex shrink-0"
        textClassName="text-foreground"
        taglineClassName="text-muted-foreground"
      />

      {/* Search */}
      <div ref={searchRef} className="relative max-w-md w-full">
        <div
          className={cn(
            "flex items-center gap-2 px-3 py-2 rounded-xl border transition-all duration-200",
            "w-full bg-muted",
            searchFocused ? "border-primary ring-2 ring-primary/10" : "border-border"
          )}
        >
          {isSearching ? (
            <Loader2 size={16} className="flex-shrink-0 text-primary animate-spin" />
          ) : (
            <Search size={16} className="flex-shrink-0 text-muted-foreground" />
          )}
          <input
            type="text"
            placeholder="Search users, events, bookings, tickets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent border-none outline-none text-sm w-full text-foreground placeholder:text-muted-foreground"
            onFocus={() => {
              setSearchFocused(true);
              if (searchQuery.length >= 2) setShowSearchResults(true);
            }}
            onBlur={() => setSearchFocused(false)}
          />
          {searchQuery && (
            <button
              onClick={clearSearch}
              className="flex-shrink-0 w-5 h-5 rounded-full bg-muted-foreground/20 hover:bg-muted-foreground/30 flex items-center justify-center transition-colors"
            >
              <X size={12} className="text-muted-foreground" />
            </button>
          )}
          <kbd className="hidden md:inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground bg-background border border-border rounded">
            ⌘K
          </kbd>
        </div>

        {/* Search Results Dropdown */}
        {showSearchResults && (
          <div className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-2xl shadow-lg z-50 overflow-hidden max-h-[400px] overflow-y-auto">
            {isSearching ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 size={20} className="animate-spin text-primary" />
                <span className="ml-2 text-sm text-muted-foreground">Searching...</span>
              </div>
            ) : searchResults.length === 0 ? (
              <div className="p-6 text-center">
                <Search size={32} className="mx-auto text-muted-foreground/50 mb-2" />
                <p className="text-sm text-muted-foreground">No results found for "{searchQuery}"</p>
                <p className="text-xs text-muted-foreground/70 mt-1">Try different keywords or check your spelling</p>
              </div>
            ) : (
              <>
                <div className="px-4 py-2.5 border-b border-border bg-muted/30">
                  <p className="text-xs font-medium text-muted-foreground">
                    Found {searchResults.length} result{searchResults.length !== 1 ? "s" : ""}
                  </p>
                </div>
                <div className="divide-y divide-border">
                  {searchResults.map((result) => {
                    const Icon = searchIcons[result.type] || Users;
                    return (
                      <button
                        key={`${result.type}-${result.id}`}
                        onClick={() => handleSearchResultClick(result)}
                        className="w-full flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors text-left"
                      >
                        <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0", searchTypeColors[result.type])}>
                          <Icon size={16} className="text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground truncate">{result.title}</p>
                          <p className="text-xs text-muted-foreground truncate">{result.subtitle}</p>
                        </div>
                        <span className="text-[10px] font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full capitalize flex-shrink-0">
                          {result.type}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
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
                {ticketNotifications.length === 0 && heroNotifications.length === 0 && (
                  <div className="p-4 text-sm text-muted-foreground">No new admin notifications.</div>
                )}
                {heroNotifications.map((notif) => {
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
                          onNavigate("hero-approvals");
                        }
                        setShowNotifications(false);
                      }}
                    >
                      <div className={cn("w-2 h-2 rounded-full mt-1.5 flex-shrink-0", isUnread ? heroTypeColor(notif.type) : notifTypeColor.info)} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{notif.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{notif.message}</p>
                        <p className="text-[10px] text-muted-foreground mt-1">{new Date(notif.createdAtUtc).toLocaleString()}</p>
                      </div>
                    </div>
                  );
                })}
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
                      onNavigate(heroNotifications.length > 0 ? "hero-approvals" : "tickets");
                    }
                    setShowNotifications(false);
                  }}
                >
                  Open Admin Notifications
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
