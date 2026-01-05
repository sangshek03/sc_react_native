import { create } from "zustand";

const useStore = create((set) => ({
  isOnboardingCompleted: false,
  setIsOnboardingCompleted: (isOnboardingCompleted) =>
    set({ isOnboardingCompleted }),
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
  searchValue: "",
  setSearchValue: (searchValue) => set({ searchValue }),
  chatMediaList: [],
  setChatMediaList: (chatMediaList) => set({ chatMediaList }),
  chatKey: "",
  setChatKey: (chatKey) => set({ chatKey }),
  isNotificationReceived: false,
  setIsNotificationReceived: (isNotificationReceived) =>
    set({ isNotificationReceived }),
  isGroupNotificationReceived: false,
  setIsGroupNotificationReceived: (isGroupNotificationReceived) =>
    set({ isGroupNotificationReceived }),
  chatroomId: "",
  setChatroomId: (chatroomId) => set({ chatroomId }),
  participantList: [],
  setParticipantList: (participantList) => set({ participantList }),
  isBlocked: false,
  setIsBlocked: (isBlocked) => set({ isBlocked }),
  serverTime: "",
  setServerTime: (setServerTime) => set({ setServerTime }),
  hasContactsPermission: false,
  setHasContactsPermission: (hasContactsPermission) =>
    set({ hasContactsPermission }),
  isPickingMedia: false,
  setIsPickingMedia: (isPickingMedia) => set({ isPickingMedia }),
  isSocketInstanceChanged: false,
  setIsSocketInstanceChanged: (isSocketInstanceChanged) =>
    set({ isSocketInstanceChanged }),
  isRecordingVoice: false,
  setIsRecordingVoice: (isRecordingVoice) => set({ isRecordingVoice }),
  clearUser: () => set({ user: null }),
  clearAllChat: () => set({ allchat: [] }),
  clearGroupList: () => set({ groupList: [] }),
  clearFeedList: () => set({ feedList: [] }),
  setLoading: (isLoading) => set({ isLoading }),
  subscriptionList: [],
  setSubscriptionList: (subscriptionList) => set({ subscriptionList }),
  clearSubscriptionList: () => set({ subscriptionList: [] }),
  userId: "",
  setUserId: (userId) => set({ userId }),
}));

export default useStore;
