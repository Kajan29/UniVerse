import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User } from '../types';
import { authService } from '../services/authService';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string, userType: string) => Promise<User>;
  logout: () => void;
  updateUser: (user: User) => void;
  hasRole: (role: string) => boolean;
  hasClubRole: (clubName: string, position?: string) => boolean;
  isClubLeader: (clubName?: string) => boolean;
  isAdmin: () => boolean;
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

  const login = async (email: string, password: string, userType: string): Promise<User> => {
    const response = await authService.login(email, password, userType);
    const userData: User = {
      id: response.userId,
      email: response.email,
      firstName: response.firstName,
      lastName: response.lastName,
      userType: response.userType as 'Student' | 'Faculty' | 'Admin',
      role: response.role,
      clubRoles: response.clubRoles || [],
      isFirstLogin: response.isFirstLogin,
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

  const hasClubRole = (clubName: string, position?: string): boolean => {
    if (!user?.clubRoles) return false;
    return user.clubRoles.some((cr) => {
      const [club, pos] = cr.split(':');
      if (club.toLowerCase() !== clubName.toLowerCase()) return false;
      return position ? pos === position : true;
    });
  };

  const isClubLeader = (clubName?: string): boolean => {
    if (!user?.clubRoles) return false;
    const leaderPositions = ['president', 'vice_president', 'secretary'];
    return user.clubRoles.some((cr) => {
      const [club, pos] = cr.split(':');
      if (clubName && club.toLowerCase() !== clubName.toLowerCase()) return false;
      return leaderPositions.includes(pos);
    });
  };

  const isAdmin = (): boolean => {
    return user?.userType === 'Admin' || user?.role === 'admin' || user?.role === 'superadmin';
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
        hasClubRole,
        isClubLeader,
        isAdmin,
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
