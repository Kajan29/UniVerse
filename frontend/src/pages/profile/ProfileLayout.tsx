import { useState } from 'react';
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import ProfileAvatarImage from '@/components/profile/ProfileAvatarImage';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import {
  User,
  Edit,
  Ticket,
  Users,
  Calendar,
  Settings,
  LogOut,
  Menu,
  ChevronLeft,
  Award,
  Home,
  Trophy
} from 'lucide-react';
import { getTeamDashboardPath } from '@/utils/teamDashboard';

interface SidebarLinkProps {
  to: string;
  icon: React.ReactNode;
  label: string;
  end?: boolean;
}

function SidebarLink({ to, icon, label, end = false }: SidebarLinkProps) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200',
          'hover:bg-primary/10 hover:text-primary',
          isActive
            ? 'bg-primary/15 text-primary font-medium shadow-sm'
            : 'text-muted-foreground'
        )
      }
    >
      {icon}
      <span>{label}</span>
    </NavLink>
  );
}

function ProfileSidebar({ onClose }: { onClose?: () => void }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const sportsDashboardPath = getTeamDashboardPath(user?.teamRole);
  const hasMediaClubMembership = user?.clubMemberships?.some((m) => m.clubType === 'MediaClub') ?? false;

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const sidebarLinks = [
    { to: '/profile', icon: <User className="h-5 w-5" />, label: 'Overview', end: true },
    { to: '/profile/edit', icon: <Edit className="h-5 w-5" />, label: 'Edit Profile' },
    { to: '/profile/tickets', icon: <Ticket className="h-5 w-5" />, label: 'My Tickets' },
    { to: '/profile/clubs', icon: <Users className="h-5 w-5" />, label: 'Clubs & Achievements' },
    { to: '/profile/bookings', icon: <Calendar className="h-5 w-5" />, label: 'Booking History' },
    { to: '/profile/settings', icon: <Settings className="h-5 w-5" />, label: 'Settings' },
    ...(hasMediaClubMembership
      ? [{ to: '/profile/media-gallery', icon: <Award className="h-5 w-5" />, label: 'Media Requests' }]
      : []),
  ];

  return (
    <aside className="w-72 bg-card border-r border-border h-full flex flex-col">
      {/* Profile Header */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center gap-4">
          <Avatar className="h-16 w-16 ring-2 ring-primary/20">
            <ProfileAvatarImage
              imageUrl={user?.profileImageUrl}
              userId={user?.id}
              alt={user?.firstName}
              version={user?.profileImageUrl || 'none'}
            />
            <AvatarFallback className="bg-primary/10 text-primary text-xl font-bold">
              {user?.firstName?.charAt(0)}{user?.lastName?.charAt(0)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-lg truncate">
              {user?.firstName} {user?.lastName}
            </h3>
            <p className="text-sm text-muted-foreground truncate">
              @{user?.username || user?.email?.split('@')[0]}
            </p>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto" onClick={onClose}>
        {sidebarLinks.map((link) => (
          <SidebarLink key={link.to} {...link} />
        ))}
      </nav>

      {/* Footer Actions */}
      <div className="p-4 border-t border-border space-y-2">
        {sportsDashboardPath && (
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground"
            onClick={() => {
              navigate(sportsDashboardPath);
              onClose?.();
            }}
          >
            <Trophy className="h-5 w-5" />
            Sports Dashboard
          </Button>
        )}
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-muted-foreground hover:text-foreground"
          onClick={() => {
            navigate('/');
            onClose?.();
          }}
        >
          <Home className="h-5 w-5" />
          Back to Home
        </Button>
        <Button
          variant="ghost"
          className="w-full justify-start gap-3 text-red-500 hover:text-red-600 hover:bg-red-50"
          onClick={handleLogout}
        >
          <LogOut className="h-5 w-5" />
          Logout
        </Button>
      </div>
    </aside>
  );
}

function ProfileLayoutSkeleton() {
  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar skeleton */}
      <div className="hidden lg:block fixed top-0 left-0 h-screen w-72 bg-card border-r border-border">
        {/* Profile header */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center gap-4">
            <Skeleton className="h-16 w-16 rounded-full flex-shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-36" />
              <Skeleton className="h-4 w-24" />
            </div>
          </div>
        </div>
        {/* Nav links */}
        <div className="p-4 space-y-1">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3 rounded-lg">
              <Skeleton className="h-5 w-5 rounded flex-shrink-0" />
              <Skeleton className="h-4 w-32" />
            </div>
          ))}
        </div>
        {/* Footer */}
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-border space-y-2">
          <Skeleton className="h-10 w-full rounded-lg" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      </div>
      {/* Content area skeleton */}
      <main className="flex-1 lg:ml-72 p-4 md:p-6 lg:p-8">
        {/* Hero card */}
        <div className="rounded-xl border bg-card overflow-hidden mb-6">
          <Skeleton className="h-40 w-full rounded-none" />
          <div className="px-6 pb-6">
            <div className="flex items-end gap-4 -mt-10 mb-4">
              <Skeleton className="h-24 w-24 rounded-full border-4 border-background flex-shrink-0" />
              <div className="pb-2 flex-1 space-y-2">
                <Skeleton className="h-6 w-48" />
                <Skeleton className="h-4 w-32" />
              </div>
              <Skeleton className="h-9 w-28 rounded-md pb-2 flex-shrink-0" />
            </div>
          </div>
        </div>
        {/* Stat cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-xl border bg-card p-4 text-center space-y-2">
              <Skeleton className="h-8 w-8 rounded-full mx-auto" />
              <Skeleton className="h-6 w-10 mx-auto" />
              <Skeleton className="h-3 w-20 mx-auto" />
            </div>
          ))}
        </div>
        {/* Two info cards */}
        <div className="grid md:grid-cols-2 gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="rounded-xl border bg-card p-6 space-y-4">
              <Skeleton className="h-5 w-36" />
              {[1, 2, 3].map((j) => (
                <div key={j} className="flex items-center gap-3">
                  <Skeleton className="h-4 w-4 rounded flex-shrink-0" />
                  <Skeleton className="h-4 flex-1" />
                </div>
              ))}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default function ProfileLayout() {
  const { isAdmin, isLoading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (isLoading) {
    return <ProfileLayoutSkeleton />;
  }

  if (isAdmin()) {
    return <Navigate to="/admin/profile" replace />;
  }

  return (
    <div className="min-h-screen bg-background flex">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <div className="fixed top-0 left-0 h-screen">
          <ProfileSidebar />
        </div>
      </div>

      {/* Mobile Sidebar */}
      <Sheet open={sidebarOpen} onOpenChange={setSidebarOpen}>
        <SheetContent side="left" className="p-0 w-72">
          <ProfileSidebar onClose={() => setSidebarOpen(false)} />
        </SheetContent>
      </Sheet>

      {/* Main Content */}
      <main className="flex-1 lg:ml-72">
        {/* Mobile Header */}
        <header className="lg:hidden sticky top-0 z-40 bg-card border-b border-border px-4 py-3 flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-5 w-5" />
          </Button>
          <h1 className="font-semibold">Profile</h1>
        </header>

        {/* Page Content */}
        <div className="p-4 md:p-6 lg:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
