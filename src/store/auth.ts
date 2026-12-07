import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { createSafeStorage } from '@/lib/storage';
import { authenticatedFetch } from '@/lib/api';
import { useChatStore } from './chat';

export interface User {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  role?: 'user' | 'instructor' | 'admin';
  avatar_url?: string;
  title?: string;
  bio?: string;
  linkedin_url?: string;
  commission_percent?: number;
  courses?: string[];
  createdAt?: string;
  user_metadata?: {
    first_name?: string;
    last_name?: string;
    role?: 'user' | 'instructor' | 'admin';
    avatar_url?: string;
  };
}

interface AuthData {
  user: User | null;
  users: User[];
  instructors: User[];
  token: string | null;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  isDataLoading: boolean;
  error: string | null;
}

interface AuthActions {
  signup: (email: string, password: string, firstName: string, lastName: string, phone?: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  getProfile: () => Promise<void>;
  getAllUsers: () => Promise<void>;
  getInstructors: () => Promise<void>;
  updateProfile: (data: { title?: string; avatar_url?: string; bio?: string; linkedin_url?: string }, token: string) => Promise<void>;
  updateUser: (id: string, data: Partial<User>) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
  resetPassword: (password: string, token: string) => Promise<void>;
  googleLogin: (credential: string) => Promise<void>;
  clearError: () => void;
}

import { API_ENDPOINTS } from '@/config/api';

export type AuthStore = AuthData & AuthActions;

const API_URL = API_ENDPOINTS.auth;


export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      // State
      user: null,
      users: [],
      instructors: [],
      token: null,
      isAuthenticated: false,
      isAuthLoading: false,
      isDataLoading: false,
      error: null,

      // Actions
      clearError: () => set({ error: null }),

      signup: async (email, password, firstName, lastName, phone) => {
        set({ isAuthLoading: true, error: null });
        try {
          const res = await authenticatedFetch(`${API_URL}/signup`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password, firstName, lastName, phone }),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.message || data.error || 'Signup failed');
          }

          const token = data.data?.session?.access_token;
          if (token) {
            set({
              token,
              isAuthenticated: true,
              isAuthLoading: false
            });
            await get().getProfile();
          } else {
            set({ isAuthLoading: false });
          }
        } catch (err: any) {
          set({ error: err.message, isAuthLoading: false });
        }
      },

      login: async (email, password) => {
        set({ isAuthLoading: true, error: null });
        try {
          const res = await authenticatedFetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password }),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.message || data.error || 'Login failed');
          }

          const token = data.data?.session?.access_token;
          if (token) {
            let initialUser = data.data?.user;
            if (initialUser?.user_metadata) {
              initialUser = { ...initialUser, ...initialUser.user_metadata };
            }
            if (initialUser && !initialUser.role && initialUser.user_metadata?.role) {
              initialUser.role = initialUser.user_metadata.role;
            }

            set({
              token,
              user: initialUser || get().user,
              isAuthenticated: true,
              isAuthLoading: false
            });

            await get().getProfile();
          } else {
            throw new Error('No token received');
          }
        } catch (err: any) {
          set({ error: err.message, isAuthLoading: false });
        }
      },

      googleLogin: async (credential) => {
        set({ isAuthLoading: true, error: null });
        try {
          const res = await authenticatedFetch(`${API_URL}/google`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ credential }),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.message || data.error || 'Google login failed');
          }

          const token = data.access_token || data.data?.session?.access_token;
          if (token) {
            let initialUser = data.user || data.data?.user;
            if (initialUser?.user_metadata) {
              initialUser = { ...initialUser, ...initialUser.user_metadata };
            }
            if (initialUser && !initialUser.role && initialUser.user_metadata?.role) {
              initialUser.role = initialUser.user_metadata.role;
            }

            set({
              token,
              user: initialUser || get().user,
              isAuthenticated: true,
              isAuthLoading: false
            });

            await get().getProfile();
          } else {
            throw new Error('No token received');
          }
        } catch (err: any) {
          set({ error: err.message, isAuthLoading: false });
        }
      },

      logout: () => {
        try {
          useChatStore.getState().disconnectSocket();
        } catch (e) {
          console.error("Failed to disconnect chat socket on logout:", e);
        }
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          error: null,
        });
      },

      getProfile: async () => {
        const { token } = get();
        if (!token) return;

        set({ isAuthLoading: true, error: null });
        try {
          const res = await authenticatedFetch(`${API_URL}/profile`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.message || data.error || 'Failed to fetch profile');
          }

          let fetchedUser = data.user || data;
          if (fetchedUser.user_metadata) {
            fetchedUser = { ...fetchedUser, ...fetchedUser.user_metadata };
          }
          if (fetchedUser && !fetchedUser.role && fetchedUser.user_metadata?.role) {
            fetchedUser.role = fetchedUser.user_metadata.role;
          }

          set({ user: fetchedUser, isAuthenticated: true, isAuthLoading: false });
        } catch (err: any) {
          set({
            error: err.message,
            isAuthLoading: false,
            isAuthenticated: false,
            token: null,
            user: null
          });
        }
      },

      getAllUsers: async () => {
        const { token } = get();
        if (!token) return;

        set({ isDataLoading: true, error: null });
        try {
          const res = await authenticatedFetch(`${API_URL}/users`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.message || data.error || 'Failed to fetch users');
          }

          set({ users: data.users || [], isDataLoading: false });
        } catch (err: any) {
          set({ error: err.message, isDataLoading: false });
        }
      },

      getInstructors: async () => {
        set({ isDataLoading: true, error: null });
        try {
          const res = await authenticatedFetch(`${API_URL}/instructors`, {
            method: 'GET',
            headers: { 'Content-Type': 'application/json' },
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.message || data.error || 'Failed to fetch instructors');
          }

          set({ instructors: data.instructors || [], isDataLoading: false });
        } catch (err: any) {
          set({ error: err.message, isDataLoading: false });
        }
      },

      updateProfile: async (profileData, token) => {
        set({ isDataLoading: true, error: null });
        try {
          const res = await authenticatedFetch(`${API_URL}/update-profile`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(profileData),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.error || 'Failed to update profile');
          }

          // Update local user state
          set((state) => ({
            user: state.user ? { ...state.user, ...profileData, avatar_url: data.user?.user_metadata?.avatar_url || profileData.avatar_url } : null,
            isDataLoading: false,
          }));
        } catch (err: any) {
          set({ error: err.message, isDataLoading: false });
          throw err;
        }
      },

      updateUser: async (id, userData) => {
        const { token } = get();
        if (!token) return;

        set({ isDataLoading: true, error: null });
        try {
          const res = await authenticatedFetch(`${API_URL}/users/${id}`, {
            method: 'PUT',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(userData),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.message || data.error || 'Failed to update user');
          }

          await get().getAllUsers();
        } catch (err: any) {
          set({ error: err.message, isDataLoading: false });
          throw err;
        }
      },

      deleteUser: async (id) => {
        const { token } = get();
        if (!token) return;

        set({ isDataLoading: true, error: null });
        try {
          const res = await authenticatedFetch(`${API_URL}/users/${id}`, {
            method: 'DELETE',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json',
            },
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.message || data.error || 'Failed to delete user');
          }

          set((state) => ({
            users: state.users.filter((u) => u.id !== id),
            isDataLoading: false,
          }));
        } catch (err: any) {
          set({ error: err.message, isDataLoading: false });
          throw err;
        }
      },

      forgotPassword: async (email) => {
        set({ isAuthLoading: true, error: null });
        try {
          const res = await authenticatedFetch(`${API_URL}/forgot-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email }),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.message || data.error || 'Failed to request password reset');
          }

          set({ isAuthLoading: false });
        } catch (err: any) {
          set({ error: err.message, isAuthLoading: false });
          throw err;
        }
      },

      resetPassword: async (password, token) => {
        set({ isAuthLoading: true, error: null });
        try {
          const res = await authenticatedFetch(`${API_URL}/reset-password`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password, token }),
          });

          const data = await res.json();
          if (!res.ok) {
            throw new Error(data.message || data.error || 'Failed to reset password');
          }

          set({ isAuthLoading: false });
        } catch (err: any) {
          set({ error: err.message, isAuthLoading: false });
          throw err;
        }
      },
    }),
    {
      name: 'benaa-auth-storage',
      storage: createJSONStorage(() => createSafeStorage()),
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
