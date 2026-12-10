import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiClient, setClientToken, getClientToken } from '../api/client';

export interface User {
  id: string;
  username: string;
  email: string;
  status: string;
}

export interface ActiveOrganization {
  id: string;
  name: string;
  slug: string;
  type: string;
  role: string;
  permissions?: string[];
}

export interface OrgListItem {
  organizationId: string;
  name: string;
  slug: string;
  type: string;
  role: string;
  status: string;
}

interface AuthContextType {
  user: User | null;
  organization: ActiveOrganization | null;
  organizations: OrgListItem[];
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (data: any) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => Promise<void>;
  switchOrganization: (orgId: string) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [organization, setOrganization] = useState<ActiveOrganization | null>(null);
  const [organizations, setOrganizations] = useState<OrgListItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const fetchProfile = async () => {
    try {
      const res = await apiClient.get('/auth/me');
      if (res.data?.success) {
        setUser(res.data.data.user);
        setOrganization(res.data.data.activeOrganization);

        const orgsRes = await apiClient.get('/auth/organizations');
        if (orgsRes.data?.success) {
          setOrganizations(orgsRes.data.data);
        }
      }
    } catch (err) {
      setUser(null);
      setOrganization(null);
      setClientToken(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const token = getClientToken();
    if (token) {
      fetchProfile();
    } else {
      setIsLoading(false);
    }
  }, []);

  const login = async (credentials: any) => {
    const res = await apiClient.post('/auth/login', credentials);
    if (res.data?.success) {
      setClientToken(res.data.data.accessToken);
      setUser(res.data.data.user);
      setOrganization(res.data.data.currentOrganization);
      await fetchProfile();
    }
  };

  const register = async (formData: any) => {
    const res = await apiClient.post('/auth/register', formData);
    if (res.data?.success) {
      setClientToken(res.data.data.accessToken);
      setUser(res.data.data.user);
      setOrganization(res.data.data.currentOrganization);
      await fetchProfile();
    }
  };

  const logout = async () => {
    try {
      await apiClient.post('/auth/logout');
    } catch (e) {
      // ignore
    } finally {
      setClientToken(null);
      setUser(null);
      setOrganization(null);
      setOrganizations([]);
    }
  };

  const switchOrganization = async (orgId: string) => {
    const res = await apiClient.post('/auth/switch-organization', { organizationId: orgId });
    if (res.data?.success) {
      setClientToken(res.data.data.accessToken);
      setUser(res.data.data.user);
      setOrganization(res.data.data.currentOrganization);
      await fetchProfile();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        organization,
        organizations,
        isAuthenticated: !!user,
        isLoading,
        login,
        register,
        logout,
        switchOrganization,
        refreshProfile: fetchProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

