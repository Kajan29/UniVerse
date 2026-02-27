import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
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

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    const token = localStorage.getItem('accessToken');
    if (storedUser && token) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem('user');
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
      }
    }
    setIsLoading(false);
  }, []);

  const login = async (email: string, password: string): Promise<User> => {
    const response = await authService.login(email, password);
    const userData: User = {
      id: response.userId,
      email: response.email,
      username: response.username,
      firstName: response.firstName,
      lastName: response.lastName,
      userType: response.userType as 'User' | 'Admin',
      role: response.role,
      isFirstLogin: response.isFirstLogin,
      clubMemberships: response.clubMemberships || [],
    };
    localStorage.setItem('accessToken', response.accessToken);
    localStorage.setItem('refreshToken', response.refreshToken);
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const logout = () => {
    authService.logout().catch(() => {});
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    setUser(null);
  };

  const updateUser = (updatedUser: User) => {
    localStorage.setItem('user', JSON.stringify(updatedUser));
    setUser(updatedUser);
  };

  const hasRole = (role: string): boolean => {
    if (!user) return false;
    return user.role?.toLowerCase() === role.toLowerCase() || user.userType?.toLowerCase() === role.toLowerCase();
  };

  const isAdmin = (): boolean => {
    return user?.userType === 'Admin' || user?.role === 'admin' || user?.role === 'superadmin';
  };

  const hasLeadershipRole = (): boolean => {
    if (!user || !user.clubMemberships) return false;
    return user.clubMemberships.some(m => m.isLeadership);
  };

  const getLeadershipClubs = (): ClubMembershipInfo[] => {
    if (!user || !user.clubMemberships) return [];
    return user.clubMemberships.filter(m => m.isLeadership);
  };

  const isClubLeader = (clubType: string): boolean => {
    if (!user || !user.clubMemberships) return false;
    return user.clubMemberships.some(m => m.clubType === clubType && m.isLeadership);
  };

  const isClubMember = (clubType: string): boolean => {
    if (!user || !user.clubMemberships) return false;
    return user.clubMemberships.some(m => m.clubType === clubType);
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
