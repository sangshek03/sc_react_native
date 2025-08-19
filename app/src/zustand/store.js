import { create } from "zustand";

const useStore = create((set) => ({
  initialRouteName: "onboarding",
  setInitialRouteName: (initialRouteName) => set({ initialRouteName }),
  user: null, // { name: string, email: string, ... }
  isLoading: true,
  allchat: [],
  setAllChat: (allchat) => set({ allchat }),
  groupList: [],
  setGroupList: (groupList) => set({ groupList }),
  setUser: (user) => set({ user }),
  feedList: [],
  setFeedList: (feedList) => set({ feedList }),
  tabIndex: 0,
  setTabIndex: (tabIndex) => set({ tabIndex }),
  selectedContacts: [],
  setSelectedContacts: (selectedContacts) => set({ selectedContacts }),
  clearUser: () => set({ user: null }),
  clearAllChat: () => set({ allchat: [] }),
  clearFeedList: () => set({ feedList: [] }),
  setLoading: (isLoading) => set({ isLoading }),
}));

export default useStore;
