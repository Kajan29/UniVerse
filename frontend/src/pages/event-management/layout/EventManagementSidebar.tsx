import {
  LayoutDashboard,
  Users,
  PartyPopper,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Home,
  CalendarDays,
  HandHeart,
  Sparkles,
  ClipboardList,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { cn } from "../../../utils/cn";
import { useAuth } from "../../../context/AuthContext";
import { useNavigate } from "react-router-dom";

interface SidebarProps {
  activeItem: string;
  onItemClick: (id: string) => void;
  collapsed: boolean;
  onToggle: () => void;
  pendingCounts?: Record<string, number>; // Track pending items per section
}

const navItems = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard, color: "from-blue-500 to-blue-600" },
  { id: "events", label: "Events", icon: CalendarDays, color: "from-purple-500 to-purple-600" },
  { id: "activities", label: "Activities", icon: Sparkles, color: "from-pink-500 to-pink-600" },
  { id: "eventRequests", label: "Event Requests", icon: ClipboardList, color: "from-orange-500 to-orange-600" },
  { id: "volunteers", label: "Volunteer Services", icon: HandHeart, color: "from-red-500 to-red-600" },
  { id: "members", label: "Members", icon: Users, color: "from-cyan-500 to-cyan-600" },
];

export const EventManagementSidebar = ({ 
  activeItem, 
  onItemClick, 
  collapsed, 
  onToggle,
  pendingCounts = {}
}: SidebarProps) => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const goToMainDashboard = () => {
    navigate("/");
  };

  const totalPending = Object.values(pendingCounts).reduce((a, b) => a + b, 0);

  return (
    <aside
      className={cn(
        "flex flex-col h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900 border-r border-slate-700 shadow-2xl",
        "transition-all duration-300 ease-in-out flex-shrink-0",
        collapsed ? "w-20" : "w-72"
      )}
    >
      {/* Logo Section */}
      <div className="flex items-center justify-between px-4 py-6 border-b border-slate-700/50 bg-gradient-to-r from-violet-600/10 to-purple-600/10">
        <div className={cn("flex items-center gap-3 overflow-hidden", collapsed && "justify-center w-full")}>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 via-violet-600 to-purple-700 flex items-center justify-center flex-shrink-0 shadow-xl shadow-violet-500/20">
            <PartyPopper size={22} className="text-white" />
          </div>
          {!collapsed && (
            <div className="flex-1">
              <span className="font-extrabold text-base leading-none text-white">Events</span>
              <p className="text-gray-400 text-xs leading-tight mt-0.5">Management</p>
            </div>
          )}
        </div>
        {!collapsed && (
          <button
            onClick={onToggle}
            className="w-7 h-7 rounded-lg flex items-center justify-center bg-slate-700/40 text-gray-400 hover:text-white hover:bg-violet-600 transition-all duration-200"
          >
            <ChevronLeft size={16} />
          </button>
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && (
        <button
          onClick={onToggle}
          className="mx-auto mt-4 w-9 h-9 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-violet-600 transition-all duration-200 bg-slate-700/40"
        >
          <ChevronRight size={16} />
        </button>
      )}

      {/* Quick Stats */}
      {!collapsed && totalPending > 0 && (
        <div className="mx-3 mt-4 px-3 py-2 bg-orange-500/10 border border-orange-500/30 rounded-lg">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="text-orange-400 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-300">Pending Requests</p>
              <p className="text-lg font-bold text-orange-400">{totalPending}</p>
            </div>
          </div>
        </div>
      )}

      {/* Nav Items */}
      <nav className="flex-1 px-2 py-5 space-y-1.5 overflow-y-auto overflow-x-hidden">
        {!collapsed && (
          <p className="text-gray-500 text-[10px] font-semibold uppercase tracking-widest px-3 mb-4">
            Navigation
          </p>
        )}
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeItem === item.id;
          const pending = pendingCounts[item.id] || 0;
          
          return (
            <button
              key={item.id}
              onClick={() => onItemClick(item.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium",
                "transition-all duration-200 group relative",
                isActive
                  ? `text-white shadow-lg bg-gradient-to-r ${item.color} shadow-violet-500/25`
                  : "text-gray-300 hover:text-white hover:bg-slate-700/50"
              )}
            >
              {isActive && (
                <span className="absolute left-0 top-0 bottom-0 w-1 bg-white rounded-r-full shadow-lg" />
              )}
              <div className="flex-shrink-0">
                <Icon
                  size={20}
                  className={cn(
                    "transition-transform duration-200 group-hover:scale-110",
                    isActive ? "text-white" : ""
                  )}
                />
              </div>
              {!collapsed && (
                <span className="flex-1 text-left truncate">{item.label}</span>
              )}
              {!collapsed && pending > 0 && (
                <span className="flex items-center justify-center min-w-6 h-6 px-1.5 bg-orange-500 text-white text-xs font-bold rounded-full">
                  {pending}
                </span>
              )}
              {/* Tooltip for collapsed */}
              {collapsed && (
                <div className="absolute left-full ml-3 px-3 py-1.5 text-white text-xs font-medium rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-lg bg-slate-700 border border-slate-600">
                  {item.label}
                  {pending > 0 && <span className="ml-2 text-orange-400">({pending})</span>}
                </div>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Actions */}
      <div className="px-2 pb-5 border-t border-slate-700/50 pt-3 space-y-2">
        <button 
          onClick={goToMainDashboard}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium",
            "text-gray-300 hover:bg-blue-500/20 hover:text-blue-300 transition-all duration-200 group",
            collapsed && "justify-center"
          )}
        >
          <Home size={20} className="flex-shrink-0 group-hover:scale-110 transition-transform duration-200" />
          {!collapsed && <span>Main Dashboard</span>}
        </button>
        <button 
          onClick={handleLogout}
          className={cn(
            "w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium",
            "text-gray-300 hover:bg-red-500/20 hover:text-red-300 transition-all duration-200 group",
            collapsed && "justify-center"
          )}
        >
          <LogOut size={20} className="flex-shrink-0 group-hover:translate-x-1 transition-transform duration-200" />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </aside>
  );
};
