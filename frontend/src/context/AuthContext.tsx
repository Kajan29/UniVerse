import { createContext, useContext, useState, useEffect, useRef, useCallback, ReactNode } from 'react';
import { User, ClubMembershipInfo } from '../types';
import { authService } from '../services/authService';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  logout: () => void;
  updateUser: (user: User) => void;
  hasRole: (role: string) => boolean;
  isAdmin: () => boolean;
  hasLeadershipRole: () => boolean;
  getLeadershipClubs: () => ClubMembershipInfo[];
  isClubLeader: (clubType: string) => boolean;
  isClubMember: (clubType: string) => boolean;
  hasAnyClubMembership: () => boolean;
  getClubMemberships: () => ClubMembershipInfo[];
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AUTH_SESSION_EXPIRY_KEY = 'authSessionExpiresAt';
const DEFAULT_AUTO_LOGOUT_MINUTES = 60;

const getAutoLogoutMs = (): number => {
  // Respect the configured session timeout when present, otherwise use the project default.
  const configuredMinutes = Number(import.meta.env.VITE_AUTH_AUTO_LOGOUT_MINUTES);
  const minutes = Number.isFinite(configuredMinutes) && configuredMinutes > 0
    ? configuredMinutes
    : DEFAULT_AUTO_LOGOUT_MINUTES;

  return minutes * 60 * 1000;
};

const getStoredSessionExpiry = (): number | null => {
  // Persist the session expiry separately so refreshes do not silently extend the login.
  const raw = localStorage.getItem(AUTH_SESSION_EXPIRY_KEY);
  if (!raw) return null;

  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const getJwtExpiryFromToken = (token: string): number | null => {
  // Fall back to the JWT exp claim if the dedicated session timestamp is missing.
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const payload = JSON.parse(atob(padded));

    if (typeof payload.exp !== 'number') return null;
    return payload.exp * 1000;
  } catch {
    return null;
  }
};

const clearAuthStorage = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
  localStorage.removeItem(AUTH_SESSION_EXPIRY_KEY);
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const logoutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearLogoutTimer = useCallback(() => {
    if (logoutTimerRef.current) {
      clearTimeout(logoutTimerRef.current);
      logoutTimerRef.current = null;
    }
  }, []);

  const logout = useCallback(() => {
    clearLogoutTimer();
    authService.logout().catch(() => {});
    clearAuthStorage();
    setUser(null);
  }, [clearLogoutTimer]);

  const scheduleAutoLogout = useCallback((sessionExpiryAt: number) => {
    clearLogoutTimer();

    const timeoutMs = sessionExpiryAt - Date.now();
    if (timeoutMs <= 0) {
      logout();
      return;
    }

    logoutTimerRef.current = setTimeout(() => {
      logout();
    }, timeoutMs);
  }, [clearLogoutTimer, logout]);

  useEffect(() => {
    // Rehydrate auth state from localStorage only when both the token and user record still exist.
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('accessToken');

    if (storedUser && token) {
      try {
        const parsedUser = JSON.parse(storedUser) as User;
        const storedExpiry = getStoredSessionExpiry();
        const tokenExpiry = getJwtExpiryFromToken(token);
        const sessionExpiryAt = storedExpiry ?? tokenExpiry ?? (Date.now() + getAutoLogoutMs());

        // If the stored session is already expired, clear everything instead of reusing stale credentials.
        if (sessionExpiryAt <= Date.now()) {
          clearAuthStorage();
        } else {
          localStorage.setItem(AUTH_SESSION_EXPIRY_KEY, sessionExpiryAt.toString());
          setUser(parsedUser);
          scheduleAutoLogout(sessionExpiryAt);
        }
      } catch {
        clearAuthStorage();
      }
    }

    setIsLoading(false);
  }, [scheduleAutoLogout]);

  const login = async (email: string, password: string): Promise<User> => {
    // The auth service returns the raw token payload; this context converts it into the app's User shape.
    const response = await authService.login(email, password);
    const userData: User = {
      id: response.userId,
      email: response.email,
      username: response.username,
      firstName: response.firstName,
      lastName: response.lastName,
      phoneNumber: response.phoneNumber,
      profileImageUrl: response.profileImageUrl,
      userType: response.userType as 'User' | 'Admin',
      role: response.role,
      teamId: response.teamId,
      teamRole: response.teamRole,
      teamName: response.teamName,
      isFirstLogin: response.isFirstLogin,
      clubMemberships: response.clubMemberships || [],
    };

    const sessionExpiryAt = Date.now() + getAutoLogoutMs();

  // Keep the token, refresh token, and derived user record in sync for later reloads.
    localStorage.setItem('accessToken', response.accessToken);
    localStorage.setItem('refreshToken', response.refreshToken);
    localStorage.setItem('user', JSON.stringify(userData));
    localStorage.setItem(AUTH_SESSION_EXPIRY_KEY, sessionExpiryAt.toString());
    setUser(userData);
    scheduleAutoLogout(sessionExpiryAt);

    return userData;
  };

  useEffect(() => {
    return () => {
      clearLogoutTimer();
    };
  }, [clearLogoutTimer]);

  const updateUser = (updatedUser: User) => {
    localStorage.setItem('user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  const normalizeClubType = (value: string): string => {
    return (value || '').replace(/[^a-z0-9]/gi, '').toLowerCase();
  };

  const isLeadershipPosition = (position?: string): boolean => {
    if (!position) return false;

    const normalized = position.toLowerCase();
    return normalized === 'president'
      || normalized === 'vicepresident'
      || normalized === 'vice president'
      || normalized === 'secretary'
      || normalized === 'treasurer';
  };

  const hasRole = (role: string): boolean => {
    if (!user) return false;
    return user.role?.toLowerCase() === role.toLowerCase() || user.userType?.toLowerCase() === role.toLowerCase();
  };

  const isAdmin = (): boolean => {
    // Admin routing is derived from both the high-level userType and the stored role field.
    return user?.userType === 'Admin' || user?.role === 'admin' || user?.role === 'superadmin';
  };

  const hasLeadershipRole = (): boolean => {
    if (!user || !user.clubMemberships) return false;
    return user.clubMemberships.some(m => m.isLeadership || isLeadershipPosition(m.position));
  };

  const getLeadershipClubs = (): ClubMembershipInfo[] => {
    if (!user || !user.clubMemberships) return [];
    return user.clubMemberships.filter(m => m.isLeadership || isLeadershipPosition(m.position));
  };

  const isClubLeader = (clubType: string): boolean => {
    if (!user || !user.clubMemberships) return false;

    const requestedClub = normalizeClubType(clubType);
    console.log('[isClubLeader] Checking for:', clubType, '→ normalized:', requestedClub);
    
    const result = user.clubMemberships.some(m => {
      const membershipClub = normalizeClubType(m.clubType);
      const isMatch = membershipClub === requestedClub;
      const isLeader = m.isLeadership || isLeadershipPosition(m.position);
      
      console.log('[isClubLeader] Membership:', {
        original: m.clubType,
        normalized: membershipClub,
        position: m.position,
        isLeadership: m.isLeadership,
        isLeadershipPosition: isLeadershipPosition(m.position),
        isMatch,
        isLeader,
        passes: isMatch && isLeader
      });
      
      return isMatch && isLeader;
    });
    
    console.log('[isClubLeader] Final result:', result);
    return result;
  };

  const isClubMember = (clubType: string): boolean => {
    if (!user || !user.clubMemberships) return false;

    const requestedClub = normalizeClubType(clubType);
    return user.clubMemberships.some(m => normalizeClubType(m.clubType) === requestedClub);
  };

  const hasAnyClubMembership = (): boolean => {
    if (!user || !user.clubMemberships) return false;
    return user.clubMemberships.length > 0;
  };

  const getClubMemberships = (): ClubMembershipInfo[] => {
    if (!user || !user.clubMemberships) return [];
    return user.clubMemberships;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        updateUser,
        hasRole,
        isAdmin,
        hasLeadershipRole,
        getLeadershipClubs,
        isClubLeader,
        isClubMember,
        hasAnyClubMembership,
        getClubMemberships,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
