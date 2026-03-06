import { useState } from "react";
import { Search, Sun, Moon, User, PartyPopper } from "lucide-react";
import { cn } from "../../../utils/cn";
import { useAuth } from "../../../context/AuthContext";
import { Badge } from "@/components/ui/badge";

interface NavbarProps {
  darkMode: boolean;
  onToggleDark: () => void;
  pageTitle: string;
}

export const EventManagementNavbar = ({ darkMode, onToggleDark, pageTitle }: NavbarProps) => {
  const [searchFocused, setSearchFocused] = useState(false);
  const { user, getLeadershipClubs } = useAuth();

  const eventMembership = getLeadershipClubs().find(
    (c) => c.clubType.toLowerCase().includes('event')
  );
  const position = eventMembership?.positionDisplayName || "Leader";

  const userInitials = user?.firstName && user?.lastName 
    ? `${user.firstName[0]}${user.lastName[0]}`.toUpperCase()
    : user?.username?.substring(0, 2).toUpperCase() || "EM";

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
          searchFocused ? "border-violet-500 ring-2 ring-violet-500/10" : "border-border"
        )}
      >
        <Search size={16} className="flex-shrink-0 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search events, members, activities..."
          className="bg-transparent border-none outline-none text-sm w-full text-foreground"
          onFocus={() => setSearchFocused(true)}
          onBlur={() => setSearchFocused(false)}
        />
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-3">
        {/* Dark mode toggle */}
        <button
          onClick={onToggleDark}
          className="w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 bg-muted text-muted-foreground hover:text-foreground"
          aria-label="Toggle dark mode"
        >
          {darkMode ? <Sun size={17} /> : <Moon size={17} />}
        </button>

        {/* Position Badge */}
        <Badge className="hidden md:flex bg-violet-100 text-violet-700 border border-violet-200 hover:bg-violet-100">
          {position}
        </Badge>

        {/* User Info */}
        <div className="hidden md:flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-600 to-purple-700 flex items-center justify-center text-white text-xs font-bold shadow-md">
            {userInitials}
          </div>
          <div className="text-sm">
            <div className="font-medium text-foreground">
              {user?.firstName} {user?.lastName}
            </div>
            <div className="text-xs text-muted-foreground">Event Management</div>
          </div>
        </div>
      </div>
    </header>
  );
};
