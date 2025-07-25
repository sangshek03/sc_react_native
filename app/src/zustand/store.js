import { create } from 'zustand';

const useStore = create(set => ({
  user: null, // { name: string, email: string, ... }
  isLoading: true,

  setUser: user => set({ user }),
  clearUser: () => set({ user: null }),
  setLoading: isLoading => set({ isLoading }),
}));

export default useStore;
