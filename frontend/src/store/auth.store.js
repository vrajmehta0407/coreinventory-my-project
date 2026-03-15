import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      sessionId: null,
      isAuthenticated: false,

      /** Called after successful login / register / OAuth */
      login: (user, token, sessionId) =>
        set({ user, token, sessionId: sessionId || null, isAuthenticated: true }),

      /** Update just the access token (used after refresh) */
      setToken: (token) => set({ token }),

      /** Update user profile fields */
      updateUser: (user) => set({ user }),

      /** Clear everything and return to unauthenticated state */
      logout: () =>
        set({ user: null, token: null, sessionId: null, isAuthenticated: false }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        sessionId: state.sessionId,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
