import {
  LayoutDashboard,
  Users,
  Trophy,
  Camera,
  CalendarDays,
  BookOpen,
  BarChart3,
  Database,
  Settings,
  LogOut,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Building2,
  LifeBuoy,
  Home,
  UserCircle,
} from "lucide-react";
import { cn } from "../../../utils/cn";
import { useAuth } from "../../../context/AuthContext";
import { useNavigate } from "react-router-dom";

interface SidebarProps {
  activeItem: string;
  onItemClick: (id: string) => void;
  collapsed: boolean;
  onToggle: () => void;
}

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "users", label: "User Management", icon: Users },
  { id: "club-management", label: "Club Management", icon: Building2 },
  { id: "sports", label: "Sports Management", icon: Trophy },
  { id: "media", label: "Media Club", icon: Camera },
  { id: "events", label: "Event Management", icon: CalendarDays },
  { id: "tickets", label: "Support Tickets", icon: LifeBuoy },
  { id: "bookings", label: "Study Area Bookings", icon: BookOpen },
  { id: "study-area", label: "Study Area Creator", icon: BookOpen },
  { id: "database-settings", label: "Database Settings", icon: Database },
  { id: "reports", label: "Reports & Analytics", icon: BarChart3 },
  { id: "settings", label: "Settings", icon: Settings },
  { id: "profile", label: "My Profile", icon: UserCircle },
];

export const AdminSidebar = ({ activeItem, onItemClick, collapsed, onToggle }: SidebarProps) => {
  const { logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside
      className={cn(
        "flex flex-col h-screen bg-sidebar border-r border-sidebar-border shadow-sidebar",
        "transition-all duration-300 ease-in-out flex-shrink-0",
        collapsed ? "w-16" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="flex items-center justify-between px-4 py-5 border-b border-sidebar-border">
        <div className={cn("flex items-center gap-3 overflow-hidden", collapsed && "justify-center")}>
          <div className="w-9 h-9 rounded-xl gradient-red flex items-center justify-center flex-shrink-0 shadow-lg">
            <GraduationCap size={20} className="text-white" />
          </div>
          {!collapsed && (
            <div>
              <span className="font-extrabold text-lg leading-none" style={{ background: 'linear-gradient(135deg, #ffffff 0%, #c4b5fd 50%, #a78bfa 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>UniVerse</span>
              <p className="text-gray-400 text-[10px] leading-tight mt-0.5">Management System</p>
            </div>
          )}
        </div>
        <button
          onClick={onToggle}
          className={cn(
            "w-6 h-6 rounded-full flex items-center justify-center bg-sidebar-accent",
            "text-gray-400 hover:text-white hover:bg-red-500 transition-all duration-200",
            collapsed && "hidden"
          )}
        >
          <ChevronLeft size={14} />
        </button>
      </div>

      {/* Expand button when collapsed */}
      {collapsed && (
        <button
          onClick={onToggle}
          className="mx-auto mt-3 w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-white hover:bg-red-500 transition-all duration-200 bg-sidebar-accent"
        >
          <ChevronRight size={14} />
        </button>
      )}

      {/* Nav Items */}
      <nav className="flex-1 px-2 py-4 space-y-1 overflow-y-auto overflow-x-hidden">
        {!collapsed && (
          <p className="text-gray-400 text-[10px] font-semibold uppercase tracking-widest px-3 mb-3">
            Main Menu
          </p>
        )}
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeItem === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onItemClick(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium",
                "transition-all duration-200 group relative",
                isActive
                  ? "text-white shadow-md bg-sidebar-accent"
                  : "text-gray-400 hover:text-white"
              )}
            >
              {isActive && (
                <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-red-500 rounded-r-full" />
              )}
              <Icon
                size={18}
                className={cn(
                  "flex-shrink-0 transition-transform duration-200 group-hover:scale-110",
                  isActive ? "text-red-500" : ""
                )}
              />
              {!collapsed && (
                <span className="flex-1 text-left truncate">{item.label}</span>
              )}
              {/* Tooltip for collapsed */}
              {collapsed && (
                <div className="absolute left-full ml-2 px-2 py-1 text-white text-xs rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-lg bg-sidebar-accent"
                >
                  {item.label}
                </div>
              )}
            </button>
          );
        })}
      </nav>

      {/* Back to Home & Logout */}
      <div className="px-2 pb-4 border-t border-sidebar-border pt-3 space-y-1">
        <button 
          onClick={() => navigate("/")}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:bg-blue-500/20 hover:text-blue-400 transition-all duration-200 group"
        >
          <Home size={18} className="flex-shrink-0 group-hover:scale-110 transition-transform duration-200" />
          {!collapsed && <span>Back to Home</span>}
          {collapsed && (
            <div className="absolute left-full ml-2 px-2 py-1 text-white text-xs rounded-md whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-lg bg-sidebar-accent">
              Back to Home
            </div>
          )}
        </button>
        <button 
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:bg-red-500/20 hover:text-red-400 transition-all duration-200 group"
        >
          <LogOut size={18} className="flex-shrink-0 group-hover:translate-x-1 transition-transform duration-200" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
};
