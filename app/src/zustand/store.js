import { create } from "zustand";

const useStore = create((set) => ({
  user: null, // { name: string, email: string, ... }
  isLoading: true,
  allchat: [],
  setAllChat: (allchat) => set({ allchat }),
  setUser: (user) => set({ user }),
  feedList: [],
  setFeedList: (feedList) => set({ feedList }),
  clearUser: () => set({ user: null }),
  clearAllChat: () => set({ allchat: [] }),
  clearFeedList: () => set({ feedList: [] }),
  setLoading: (isLoading) => set({ isLoading }),
  subscriptionList:[],
  setSubscriptionList: (subscriptionList) => set({subscriptionList}),
  clearSubscriptionList: () => set({subscriptionList:[]})
}));

export default useStore;
