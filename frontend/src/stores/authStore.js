import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set) => ({
      token: null,
      admin: null,
      setAuth: (token, admin) => set({ token, admin }),
      logout: () => set({ token: null, admin: null }),
    }),
    {
      name: 'auth-storage',
    }
  )
);

export const useManagerStore = create(
  persist(
    (set) => ({
      managerToken: null,
      managerUser: null,
      setManager: (token, user) => set({ managerToken: token, managerUser: user }),
      logoutManager: () => set({ managerToken: null, managerUser: null }),
    }),
    {
      name: 'manager-storage',
    }
  )
);
