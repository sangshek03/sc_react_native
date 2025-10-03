import React, {
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
  useMemo,
} from "react";
import { Socket } from "socket.io-client";
import {
  StyleSheet,
  TouchableOpacity,
  ImageBackground,
  FlatList,
  TouchableWithoutFeedback,
  Alert,
  PermissionsAndroid,
  ActivityIndicator,
} from "react-native";
import {
  AppList,
  AppSafeArea,
  AppView,
} from "../../../res/components/commonComponents";
import RenderMessages from "../../../res/components/RenderMessages";
import ChatHeader from "../../../res/components/ChatHeader";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useHeaderHeight } from "@react-navigation/elements";
import { homeBG } from "../../../res/assets/Assets";
import Utility, {
  addQueryParamsToUrl,
  decrypt,
  encrypt,
  MasterDecrypt,
  requestContactsPermission,
} from "../../utils/Utility";
import { Logger, phoeHeight, phoneWidth } from "../../../res/Helper";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import {
  DocumentPickerResponse,
  keepLocalCopy,
} from "@react-native-documents/picker";
import RNFS from "react-native-fs";
import ChatTextInput from "../../../res/components/ChatTextInput";
import { disconnectSocket, getSocket, initSocket } from "../../utils/socket";
import {
  BLOCK_UNBLOCK,
  CHAT_MESSAGES,
  DELETE_MESSAGE,
  PARTICIPANT_LIST,
  ROOM_DETAILS,
  SOCKET_URL,
  UTC_NOW,
} from "../../../res/Network/URL";
import NetworkManager from "../../../res/Network/NetworkManager";
import useStore from "../../zustand/store";
import { useChatUpload } from "../../../res/hooks/useChatUpload";
import useNetworkStatus from "../../../res/hooks/useNetworkStatus";
import { useFocusEffect } from "@react-navigation/native";
import { useAudioPlayer } from "../../../res/components/AudioPlayerProvider";
import Preview from "../../../res/components/Preview";
import keys from "../../utils/keys";
import { reset } from "../../../res/navigation/rootNavigation";
import { RouteNames } from "../../../res/navigation/routenames";
import MultiMediaPreview from "../MediaPreview";
import { useMultiMediaUpload } from "../../../res/hooks/useMultiMediaUpload";
import { ChatSelectionHeader } from "../../../res/components/ChatSelectionHeader";
import Clipboard from "@react-native-clipboard/clipboard";
import { useRealm, useQuery } from "@realm/react";
import {
  saveIncomingMessage,
  upsertMessage,
  markSeenByLocalId,
  markDeliveredInRoomForRecipient,
  markAllSeenInRoomForUser,
  updateMessageStatus,
  deleteMessagesFromRealm,
  softDeleteMessages,
} from "../../realm/saveToRealm";
// AsyncStorage imports removed - using Realm-based solution instead
import {
  updateChatRoomMessage,
  checkOneOnOneRoomExists,
  updateUnreadCount,
  deleteChatRoom,
  updateChatRoomAfterMessageDelete,
  checkRoomExists,
  updateParticipantBlockStatus,
  updateParticipantDetails,
  ParticipantUpdateData,
  getChatRoomById,
} from "../../realm/chatRoomUtils";
import { useChatRooms } from "../../hooks/useChatRooms";
import { getData, removeData, saveData } from "../../utils/storage";
import Contacts from "react-native-contacts";
import ConfirmBottomSheet from "../../../res/components/ConfirmBottomSheet";
import { BottomModalMethods } from "../../../res/components/BottomSheet";

let messagesList: any[] = [];

interface Message {
  senderId: string;
  message: string;
  messageType: string;
  send_timeStamp: number;
  roomId: string;
  senderDetails?: any;
  createdAt?: string;
  isSendByUser?: boolean;
  localId?: string;
  read_status?: string;
  seen_details?: any;
  sender_name?: string;
  isDownloaded?: boolean;
}

type ChatListItem =
  | { type: "message"; message: Message }
  | { type: "date"; _id: string }; // or label: string

const ChatMessages = ({ route, navigation }: any) => {
  Logger.log("route", route?.params);
  const realm = useRealm();

  const {
    name,
    senderName,
    receiverName,
    image,
    onlineStatus,
    _id,
    phoneNumber,
    countryCode,
  } = route?.params?.participantDetails || {};
  const roomId = route?.params?.roomId;
  const userId = route?.params?.userId;

  // Track route params to detect changes when navigating to same screen
  const [currentRoomId, setCurrentRoomId] = useState(roomId || "");
  const [currentUserId, setCurrentUserId] = useState(userId || "");
  const headerHeight = useHeaderHeight();
  const theme = useContext(ThemeContext);
  const {
    chatKey,
    setChatKey,
    setIsNotificationReceived,
    user,
    isBlocked,
    setChatroomId,
    setIsPickingMedia,
    setIsBlocked,
    setIsSocketInstanceChanged,
    isSocketInstanceChanged,
  } = useStore();
  const {
    chatRooms,
    loading,
    error,
    createOneOnOneRoom,
    createGroupRoom,
    updateMessage,
    updateUnread,
  } = useChatRooms(realm, userId);
  // Force refresh when currentRoomId changes
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    Logger.log("currentRoomId changed, forcing refresh:", currentRoomId);
    setRefreshKey((prev) => prev + 1);
  }, [currentRoomId]);

  // Manual query that updates when currentRoomId changes
  const [realmMessages, setRealmMessages] = useState<any[]>([]);

  // Update messages when currentRoomId changes or when new messages are added
  useEffect(() => {
    if (!currentRoomId) {
      setRealmMessages([]);
      return;
    }

    try {
      const messages = realm
        .objects("Message")
        .filtered("roomId == $0", currentRoomId)
        .sorted("send_timeStamp", true);
      const messageArray = Array.from(messages);
      Logger.log(
        "Manual query for roomId:",
        currentRoomId,
        "Count:",
        messageArray.length
      );
      setRealmMessages(messageArray);
    } catch (error) {
      Logger.log("Error in manual query:", error);
      setRealmMessages([]);
    }
  }, [currentRoomId, realm, refreshKey]);

  // Listen to Realm changes for the current room
  useEffect(() => {
    if (!currentRoomId) return;

    const messages = realm
      .objects("Message")
      .filtered("roomId == $0", currentRoomId)
      .sorted("send_timeStamp", true);

    const listener = () => {
      const messageArray = Array.from(messages);
      Logger.log(
        "Realm listener triggered for roomId:",
        currentRoomId,
        "Count:",
        messageArray.length
      );
      setRealmMessages(messageArray);
    };

    messages.addListener(listener);

    return () => {
      messages.removeListener(listener);
    };
  }, [currentRoomId, realm]);

  // Additional listener for all message changes to catch seen status updates
  useEffect(() => {
    if (!currentRoomId) return;

    const allMessages = realm.objects("Message");

    const listener = () => {
      // Only refresh if we have messages for the current room
      const roomMessages = allMessages.filtered("roomId == $0", currentRoomId);
      if (roomMessages.length > 0) {
        Logger.log("Global message listener triggered, refreshing messages");
        setRefreshKey((prev) => prev + 1);
      }
    };

    allMessages.addListener(listener);

    return () => {
      allMessages.removeListener(listener);
    };
  }, [currentRoomId, realm]);

  // Debug logging to see if query is updating
  useEffect(() => {
    Logger.log(
      "Realm messages updated for roomId:",
      currentRoomId,
      "Count:",
      realmMessages.length
    );
  }, [realmMessages, currentRoomId]);

  const { uploadChatMedia, uploadedUrl, upload_Url } = useChatUpload();
  const { uploadMultipleChatMediaSequential } = useMultiMediaUpload();
  const { stop: stopAudioPlayer } = useAudioPlayer();
  const [serverTime, setServerTime] = useState<any>("");
  const flatListRef = useRef<FlatList>(null);
  const socketRef = useRef<Socket | null>(null);
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const isConnected = useNetworkStatus();
  const pendingMessagesRef = useRef<ChatListItem[]>([]);
  const messagesRef = useRef<ChatListItem[]>([]);
  const [previewVisible, setPreviewVisible] = React.useState(false);
  const [multiPreviewVisible, setMultiPreviewVisible] = React.useState(false);
  const [previewImage, setPreviewImage] = React.useState<string | null>(null);
  const [fileType, setFileType] = React.useState<string | null>(null);
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [groupDetails, setGroupDetails] = useState<any>();
  const [isGroup, setIsGroup] = useState(
    route?.params?.participantDetails?.isGroup ? true : false
  );
  const [groupName, setGroupName] = useState(
    route?.params?.roomDetails?.groupName || ""
  );
  const [groupImage, setGroupImage] = useState(
    route?.params?.roomDetails?.image || ""
  );
  const [showSendButton, setShowSendButton] = useState(false);
  const [userOnlineStatus, setUserOnlineStatus] = useState(onlineStatus);
  const [selectedMedia, setSelectedMedia] = useState<any>();
  const [userBlocked, setUserBlocked] = useState(false);
  const [userDetails, setUserDetails] = useState<any>();
  const [showChatSelectionHeader, setChatSelectionHeader] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [participantList, setParticipantList] = useState([]);
  const [selectedMessages, setSelectedMessages] = useState<any[]>([]);
  const [showAttachmentPicker, setShowAttachmentPicker] = useState(false);
  const [panicStatus, setPanicStatus] = useState(false);
  const [checkSelectMessageDownloaded, setCheckSelectMessageDownloaded] =
    useState(false);
  const roomActiveUsers = useRef<any>([]);
  const deleteMessageBottomSheetRef = useRef<BottomModalMethods>(null);
  const [isTyping, setIsTyping] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Pagination state for Realm - simplified
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [currentOffset, setCurrentOffset] = useState(20); // Start with initial page
  const MESSAGES_PER_PAGE = 20; // Load 20 messages per page
  const [isInitializing, setIsInitializing] = useState(false); // Start as false for faster initial render

  // Build API-like flattened structure grouped by date - optimized with useCallback
  const _buildDateGroupedList = useCallback((msgs: any[]): ChatListItem[] => {
    const groups: Record<string, Message[]> = {};
    msgs.forEach((m: any) => {
      const ts = Number(m.send_timeStamp || 0) * 1000;
      const d = new Date(ts);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
        2,
        "0"
      )}-${String(d.getDate()).padStart(2, "0")}`;
      if (!groups[key]) groups[key] = [] as any;
      groups[key].push(m as Message);
    });

    const sortedDates = Object.keys(groups).sort((a, b) => (a > b ? 1 : -1));
    const flattened: ChatListItem[] = [];
    sortedDates.forEach((dateKey) => {
      flattened.push({ type: "date", _id: dateKey });
      // sort messages within a day ascending by time
      const dayMsgs = groups[dateKey].sort(
        (x: any, y: any) => Number(x.send_timeStamp) - Number(y.send_timeStamp)
      );
      dayMsgs.forEach((msg: any) => {
        flattened.push({ type: "message", message: msg });
      });
    });

    return flattened.reverse();
  }, []);
  const _getChatKey = async (encryptedId: string) => {
    Logger.log("encryptedId", encryptedId);
    if (!encryptedId) {
      setIsInitializing(false);
      return;
    }

    setIsInitializing(true); // Start initializing when we have encryptedId
    try {
      const aesKey = MasterDecrypt(encryptedId);
      Logger.log("aesKey", aesKey);
      setChatKey(aesKey);
      setIsInitializing(false); // Chat key is ready, messages can now render
    } catch (error) {
      Logger.log("error", error);
      setIsInitializing(false); // Even on error, stop initializing to prevent infinite loading
    }
  };
  // Memoized messages list with pagination - only render when chatKey is available
  const messages = useMemo(() => {
    Logger.log(
      "Computing messages for roomId:",
      currentRoomId,
      "chatKey:",
      !!chatKey,
      "refreshKey:",
      refreshKey
    );
    if (!chatKey || !currentRoomId) return []; // Don't render messages until chatKey and roomId are available

    // Use realmMessages directly (it's already an array from the manual query)
    const allMessages = realmMessages;
    Logger.log("All messages from Realm:", allMessages.length);

    const paginatedMessages = allMessages.slice(0, currentOffset);
    const result = _buildDateGroupedList(paginatedMessages);
    Logger.log("Final messages count:", result.length);
    return result;
  }, [
    realmMessages,
    currentOffset,
    _buildDateGroupedList,
    chatKey,
    currentRoomId,
    refreshKey, // Include refreshKey to force re-computation
  ]);

  useEffect(() => {
    if (isConnected && pendingMessagesRef.current.length > 0) {
      setIsSocketConnected(false);
      //_socketConnect(isGroup);

      // Wait a bit for socket to connect, then resend pending messages
      setTimeout(() => {
        pendingMessagesRef.current.forEach((msg) => {
          if (msg.type === "message" && msg.message.localId) {
            // Resend the message via socket
            const socketMessage = {
              chatkeyId: route?.params?.chat_encryptedId,
              localId: msg.message.localId,
              roomId: msg.message.roomId,
              sender_name: msg.message.sender_name,
              roomName: (msg.message as any).roomName,
              senderId: msg.message.senderId,
              message: msg.message.message,
              sender_phoneNumber: (msg.message as any).sender_phoneNumber,
              messageType: msg.message.messageType,
              seen_details: msg.message.seen_details,
            };

            // Set up ACK timeout for resent message
            const ackTimeout = setTimeout(() => {
              Logger.log(
                "No ACK received for resent message:",
                msg.message.localId
              );
              // Keep message in pending if no ACK
            }, 10000);
            const socket = getSocket();
            socket?.emit("send_messages", socketMessage, (ack: any) => {
              Logger.log("ack for resent message", ack);
              clearTimeout(ackTimeout);

              // Update message status from pending to un_delivered
              try {
                const message = realm.objectForPrimaryKey(
                  "Message",
                  msg.message.localId
                );
                if (message) {
                  realm.write(() => {
                    const seenDetails = message.seen_details as any[];
                    const updatedSeenDetails = seenDetails.map(
                      (detail: any) => ({
                        ...detail,
                        status:
                          detail.status === "pending"
                            ? "un_delivered"
                            : detail.status,
                        ack_status: true,
                      })
                    );
                    message.seen_details = updatedSeenDetails as any;
                  });
                }
              } catch (error) {
                Logger.log(
                  "Error updating resent message status after ACK:",
                  error
                );
              }
            });

            // Message status will be updated automatically via Realm live listener
            // when the ACK is received and seen_details are updated
          }
        });
        pendingMessagesRef.current = [];
      }, 2000); // Wait 2 seconds for socket connection
    }
  }, [isConnected]);

  const getContactName = async () => {
    const status = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.READ_CONTACTS
    );
    Logger.log("getContactNamestatus", status);
    if (status) {
      _getContactName(phoneNumber);
    }
  };
  const nameCache = useRef<Record<string, string>>({});

  const [displayName, setDisplayName] = useState("");
  const [senderDisplayName, setSenderDisplayName] = useState("");
  const [contactNames, setContactNames] = useState<Record<string, string>>({});

  const _getContactName = async (phoneNumber: string) => {
    const key = phoneNumber.replace("+91", "");
    const hasContactsPermission = await getData("hasContactsPermission");
    Logger.log("hasContactsPermission", hasContactsPermission);
    if (hasContactsPermission == "true") {
      const results = await Contacts.getContactsByPhoneNumber(key);
      Logger.log("results", results);
      const found = results?.[0]?.displayName ?? key;
      nameCache.current[key] = found;
      setDisplayName(nameCache.current[key]);
      Logger.log("found", found);
      return found;
    }
  };

  const _getSenderContactName = async (phoneNumber: string) => {
    Logger.log("calling _getSenderContactName");
    const key = phoneNumber.replace("+91", "");
    const hasContactsPermission = await getData("hasContactsPermission");
    if (hasContactsPermission == "true") {
      const results = await Contacts.getContactsByPhoneNumber(key);
      Logger.log("results", results);
      const found = results?.[0]?.displayName ?? key;
      nameCache.current[key] = found;
      setSenderDisplayName(nameCache.current[key]);
      Logger.log("found", found);
      return found;
    }
  };

  // Function to get contact name for a message sender
  const getContactNameForSender = async (
    phoneNumber: string
  ): Promise<string> => {
    if (!phoneNumber) return "";

    const key = phoneNumber.replace("+91", "");

    // Get contact permission and fetch name
    const hasContactsPermission = await getData("hasContactsPermission");
    if (hasContactsPermission === "true") {
      try {
        const results = await Contacts.getContactsByPhoneNumber(key);
        const found = results?.[0]?.displayName ?? key;
        Logger.log("ff", found);
        // Cache the result
        nameCache.current[key] = found;

        // Update state
        setContactNames((prev) => ({
          ...prev,
          [key]: found,
        }));

        return found;
      } catch (error) {
        console.error("Error fetching contact name:", error);
        return key;
      }
    }

    return key;
  };

  // updateMessageStatus function removed - Realm live listeners handle UI updates automatically

  // Get pending messages from Realm
  const getPendingMessagesFromRealm = () => {
    try {
      const pendingMessages = realm
        .objects("Message")
        .filtered("roomId == $0 AND seen_details.@count > 0", currentRoomId)
        .filter((message: any) => {
          // Check if any seen_detail has pending status
          const seenDetails = message.seen_details as any[];
          return seenDetails.some((detail: any) => detail.status === "pending");
        });

      const pendingArray = Array.from(pendingMessages);
      Logger.log("Found pending messages in Realm:", pendingArray.length);
      return pendingArray;
    } catch (error) {
      Logger.log("Error getting pending messages from Realm:", error);
      return [];
    }
  };

  const _loadAndResendPendingMessages = async () => {
    try {
      const pendingMessages = getPendingMessagesFromRealm();
      if (pendingMessages.length > 0) {
        Logger.log("Found pending messages to resend:", pendingMessages.length);

        // Wait for socket connection if not connected
        if (!isSocketConnected) {
          await new Promise((resolve) => setTimeout(resolve, 3000)); // Wait 3 seconds for socket
        }

        // Resend each pending message
        for (const message of pendingMessages) {
          const socketMessage = {
            chatkeyId: route?.params?.chat_encryptedId,
            localId: message.localId,
            roomId: message.roomId,
            sender_name: message.sender_name,
            roomName: (message as any).roomName,
            senderId: message.senderId,
            message: message.message,
            messageType: message.messageType,
            seen_details: message.seen_details,
            sender_phoneNumber: (message as any).sender_phoneNumber,
          };

          // Set up ACK timeout for resent message
          const ackTimeout = setTimeout(() => {
            Logger.log("No ACK received for resent message:", message.localId);
            // Keep message in pending if no ACK
          }, 10000);

          const socket = getSocket();
          socket?.emit("send_messages", socketMessage, (ack: any) => {
            Logger.log("ack for resent message", ack);
            clearTimeout(ackTimeout);

            // Update message status from pending to un_delivered
            try {
              const realmMessage = realm.objectForPrimaryKey(
                "Message",
                message.localId
              );
              if (realmMessage) {
                realm.write(() => {
                  const seenDetails = realmMessage.seen_details as any[];
                  const updatedSeenDetails = seenDetails.map((detail: any) => ({
                    ...detail,
                    status:
                      detail.status === "pending"
                        ? "un_delivered"
                        : detail.status,
                    ack_status: true,
                  }));
                  realmMessage.seen_details = updatedSeenDetails as any;
                });
              }
            } catch (error) {
              Logger.log(
                "Error updating resent message status after ACK:",
                error
              );
            }
          });
        }
      }
    } catch (error) {
      Logger.log("Error loading and resending pending messages:", error);
    }
  };

  // Initialize currentRoomId on first mount
  useEffect(() => {
    if (roomId && !currentRoomId) {
      Logger.log("Initializing currentRoomId:", roomId);
      setCurrentRoomId(roomId);
      setCurrentUserId(userId || "");
    }
  }, [roomId, userId, currentRoomId]);

  // Effect to detect route param changes (when navigating to same screen with different params)
  useEffect(() => {
    const newRoomId = route?.params?.roomId;
    const newUserId = route?.params?.userId;

    Logger.log("Route params effect triggered", {
      newRoomId,
      currentRoomId,
      newUserId,
      currentUserId,
      isDifferent: newRoomId !== currentRoomId || newUserId !== currentUserId,
    });

    if (
      newRoomId &&
      (newRoomId !== currentRoomId || newUserId !== currentUserId)
    ) {
      Logger.log("Route params changed - updating room", {
        from: currentRoomId,
        to: newRoomId,
      });

      // Update tracked params
      setCurrentRoomId(newRoomId);
      setCurrentUserId(newUserId);

      // Reset state for new room
      setCurrentOffset(MESSAGES_PER_PAGE);
      setIsLoadingMore(false);
      setChatSelectionHeader(false);
      setSelectedIds([]);
      setSelectedMessages([]);

      // Get new chat key
      _getChatKey(route?.params?.chat_encryptedId);

      // Update group details
      setIsGroup(route?.params?.participantDetails?.isGroup ? true : false);
      setGroupName(route?.params?.roomDetails?.groupName || "");
      setGroupImage(route?.params?.roomDetails?.image || "");

      // Get contact name for new room
      getContactName();
    }
  }, [
    route?.params?.roomId,
    route?.params?.userId,
    route?.params?.chat_encryptedId,
  ]);

  useFocusEffect(
    React.useCallback(() => {
      setIsGroup(route?.params?.participantDetails?.isGroup ? true : false);
      getContactName();
      // Fast initial setup - only essential operations
      setCurrentOffset(MESSAGES_PER_PAGE);
      setIsLoadingMore(false);
      //setGroupImage("");

      // Get chat key immediately for message decryption
      _getChatKey(route?.params?.chat_encryptedId);

      // Cleanup function when screen loses focus
      return () => {
        setIsSocketInstanceChanged(false);
        _stopAllAudio();
        removeData("isPickingMedia");
      };
    }, [currentRoomId])
  );

  // Heavy operations moved to useEffect for better navigation performance
  useEffect(() => {
    // Get server time for message timestamps
    _getServerTime();

    _getGroupDetails(currentRoomId);

    // Reset unread count for this room when entering chat screen
    try {
      updateUnreadCount(realm, String(currentRoomId), 0);
    } catch (e) {
      Logger.log("unread reset error", e);
    }

    // Load and resend pending messages from previous app sessions
    _loadAndResendPendingMessages();
  }, [currentRoomId, isSocketInstanceChanged]);

  // Load contact names for all unique phone numbers in messages
  useEffect(() => {
    if (!realmMessages.length) return;

    const loadContactNames = async () => {
      const uniquePhoneNumbers = new Set<string>();

      // Collect all unique phone numbers from messages
      realmMessages.forEach((message: any) => {
        if ((message as any).sender_phoneNumber) {
          uniquePhoneNumbers.add((message as any).sender_phoneNumber);
        }
      });

      // Load contact names for each unique phone number
      for (const phoneNumber of uniquePhoneNumbers) {
        await getContactNameForSender(phoneNumber);
      }
    };

    loadContactNames();
  }, [realmMessages]);

  const _getServerTime = async () => {
    try {
      const res = await NetworkManager?.networkManagerInstance?.get(
        UTC_NOW,
        undefined,
        false
      );
      Logger.log("utc now", res);
      if (res?.utc && !isNaN(Number(res.utc))) {
        setServerTime(Number(res.utc));
        saveData("serverTime", Number(res.utc));
      }
    } catch (error) {
      Logger.log("Error fetching server time:", error);
      // Try to load from storage if API call fails
      await _getStoreServerTime();
    }
  };

  const _getStoreServerTime = async () => {
    const serverTime = await getData("serverTime");
    Logger.log("Retrieved serverTime from storage:", serverTime);
    if (serverTime && !isNaN(Number(serverTime))) {
      setServerTime(Number(serverTime));
    }
  };

  useEffect(() => {
    !isConnected && _getStoreServerTime();
  }, [isConnected]);

  useEffect(() => {
    messagesList = [];
    const socket = getSocket();
    Logger.log("socket", socket);
    return () => {
      const LeaveRoom = {
        roomId: currentRoomId,
        roomType: isGroup ? "group" : "one-to-one",
      };
      Logger.log("LeaveRoom", socket?.id);
      socket?.emit("leaveRoom", LeaveRoom);
      //removeData("localRoomData");
      // Stop all audio when component unmounts
      _stopAllAudio();
      //disconnectSocket();
    };
  }, [isSocketInstanceChanged, currentRoomId]);

  // // Re-attach event listeners when socket reconnects
  // useEffect(() => {
  //   const checkSocketAndReattach = () => {
  //     const currentSocket = getSocket();
  //     if (
  //       currentSocket &&
  //       currentSocket.connected &&
  //       currentSocket !== socketRef.current
  //     ) {
  //       Logger.log("Socket reconnected, re-attaching event listeners");
  //       socketRef.current = currentSocket;

  //       // Re-attach event listeners
  //       const attachEventListeners = (socketInstance: Socket) => {
  //         if (!socketInstance) return;

  //         // Remove existing listeners to avoid duplicates
  //         socketInstance.off("reconnect");
  //         socketInstance.off("connect_error");
  //         socketInstance.off("error");
  //         socketInstance.off("receive_messages");
  //         socketInstance.off("user_typing");
  //         socketInstance.off("user_notification");
  //         socketInstance.off("user_joined");
  //         socketInstance.off("messageSeenByUser");
  //         socketInstance.off("block_user_emit");

  //         socketInstance.on("reconnect", (attempt: any) => {
  //           console.log("✅ Reconnected on attempt:", attempt);
  //           // Re-attach event listeners after reconnection
  //         });

  //         socketInstance.on("connect_error", (err: any) => {
  //           Logger.log("❌ Connection error:", err.message);
  //         });

  //         socketInstance.on("error", (err: any) => {
  //           Logger.log("⚠️ Socket error from server:", err);
  //         });

  //         socketInstance.on("receive_messages", handleReceiveMessage);

  //         socketInstance.on("user_typing", (data: any) => {
  //           Logger.log("typing", data);
  //           setIsTyping(true);

  //           // Clear existing timeout
  //           if (typingTimeoutRef.current) {
  //             clearTimeout(typingTimeoutRef.current);
  //           }

  //           // Set new timeout to stop typing after 3 seconds
  //           typingTimeoutRef.current = setTimeout(() => {
  //             setIsTyping(false);
  //           }, 3000);
  //         });

  //         socketInstance.on("user_notification", async (data: any) => {
  //           Logger.log("user_notification", data);

  //           if (data?.roomId == currentRoomId) {
  //             if (data?.isGroup || isGroup) {
  //               if (data.messageType == "removed" && data.actionId == userId) {
  //                 try {
  //                   deleteChatRoom(realm, String(currentRoomId));
  //                 } catch (e) {
  //                   Logger.log("delete chatroom error", e);
  //                 }
  //                 Utility.sharedInstance.showToast(
  //                   "You have been removed by group admin"
  //                 );
  //                 navigation.goBack();
  //               }
  //               if (data.messageType == "left") {
  //                 const chatRoom = getChatRoomById(realm, currentRoomId);
  //                 const roomDetails = chatRoom?.roomDetails as any;

  //                 //setIsNotificationReceived(true);
  //                 Logger.log("actionId", data?.actionId);
  //                 Logger.log(
  //                   "roomDetails?.created_by",
  //                   roomDetails?.created_by
  //                 );
  //                 if (data?.actionId == roomDetails?.created_by) {
  //                   try {
  //                     deleteChatRoom(realm, String(currentRoomId));
  //                     //setIsNotificationReceived(true);
  //                     navigation.goBack();
  //                   } catch (e) {
  //                     Logger.log("delete chatroom error", e);
  //                   }
  //                 }
  //               }

  //               if (
  //                 data.messageType == "added" ||
  //                 data.messageType == "left" ||
  //                 data.messageType == "removed"
  //               ) {
  //                 const contactName = await _getContactName(
  //                   data?.receiverPhoneNumber
  //                 );
  //                 const senderContactName = await _getSenderContactName(
  //                   data?.sender_phoneNumber
  //                 );
  //                 const existing = realm.objectForPrimaryKey(
  //                   "Message",
  //                   String(data?.localId)
  //                 );
  //                 if (!existing) {
  //                   const newMessage = {
  //                     localId: data?.localId,
  //                     roomId: currentRoomId,
  //                     sender_name:
  //                       senderContactName == ""
  //                         ? data?.sender_phoneNumber
  //                         : senderContactName,
  //                     roomName: data?.roomName,
  //                     senderId: data?.userId ?? data?.senderId,
  //                     message: data?.message,
  //                     messageType: data?.messageType,
  //                     addedTo_name:
  //                       contactName == ""
  //                         ? data?.receiverPhoneNumber
  //                         : contactName,
  //                     send_timeStamp: data?.send_timeStamp, // In seconds
  //                     seen_details: [],
  //                   };
  //                   data?.senderId == user?._id
  //                     ? null
  //                     : upsertMessage(realm, newMessage);
  //                 }
  //                 updateChatRoomMessage(realm, currentRoomId, {
  //                   lastMessageTime: data?.send_timeStamp,
  //                   senderId: data?.userId ?? data?.senderId,
  //                   message: data?.message,
  //                   sender_phoneNumber: "",
  //                   messageType: data?.messageType,
  //                   unRead_count: 0,
  //                   senderName: data?.sender_name || "",
  //                   actionName: data?.isGroup
  //                     ? contactName == ""
  //                       ? data?.receiverPhoneNumber
  //                       : contactName
  //                     : "",
  //                 });
  //               }
  //             } else {
  //               if (data?.messageType == "online" && data?.senderId != userId) {
  //                 setUserOnlineStatus(true);
  //               }
  //               if (data.messageType == "offline" && data?.senderId != userId) {
  //                 setUserOnlineStatus(false);
  //               }
  //               if (data.messageType == "left") {
  //                 try {
  //                   setPanicStatus(true);
  //                   //deleteChatRoom(realm, String(roomId));
  //                 } catch (e) {
  //                   Logger.log("delete chatroom error", e);
  //                 }
  //               }
  //             }
  //           }
  //         });

  //         socketInstance.on("user_joined", (data: any) => {
  //           Logger.log("user_joined", data);
  //           if (data.roomId === currentRoomId) {
  //             Logger.log("isGroup", isGroup);

  //             try {
  //               // Bulk mark all messages in this room as seen for the joining user
  //               updateMessageStatus({
  //                 realm,
  //                 roomId: currentRoomId,
  //                 participantId: data?.joinedBy,
  //                 newStatus: "seen",
  //               });
  //             } catch (e) {
  //               Logger.log("bulk mark seen error", e);
  //             }
  //           }
  //         });

  //         socketInstance.on("messageSeenByUser", handleSeen);
  //         socketInstance.on("block_user_emit", (data: any) => {
  //           Logger.log("block_user_emitttt", data);
  //           if (data?.messageType == "blocked") {
  //             setUserBlocked(true);
  //           }
  //           if (data?.messageType == "unblocked") {
  //             setUserBlocked(false);
  //           }
  //         });
  //       };

  //       attachEventListeners(currentSocket);
  //     }
  //   };

  //   // Check every 2 seconds for socket reconnection
  //   //const interval = setInterval(checkSocketAndReattach, 2000);

  // }, [
  //   currentRoomId,
  //   isGroup,
  //   userId,
  //   realm,
  //   navigation,
  //   user?._id,
  //   isSocketInstanceChanged,
  // ]);
  const handleReceiveMessage = async (data: any) => {
    const seen_data = {
      roomId: data?.roomId,
      messageId: data?.localId,
      localId: data?.localId,
      isGroup: data?.isGroup,
    };
    Logger.log("messages", messages);
    setServerTime(data?.send_timeStamp);
    saveData("serverTime", data?.send_timeStamp);
    console.log("receive_messages", data);
    const currentSocket = getSocket();
    Logger.log("currentSocket", currentSocket.id);
    currentSocket?.emit("messageSeen", seen_data);

    // Persist received message to Realm and create room if needed; live listener will update UI
    try {
      const existing = realm.objectForPrimaryKey(
        "Message",
        String(data?.localId)
      );
      if (existing) return;
      const senderContactName = await _getSenderContactName(
        data?.sender_phoneNumber
      );
      const updatedData = {
        ...data,
        sender_name: isGroup
          ? senderContactName == ""
            ? data?.sender_phoneNumber
            : senderContactName
          : data?.sender_name,
      };

      Logger.log("updatedData", updatedData);
      saveIncomingMessage(realm, updatedData);

      updateChatRoomMessage(realm, data?.roomId, {
        lastMessageTime: data?.server_timeStamp,
        senderId: data?.senderId,
        sender_phoneNumber: data?.sender_phoneNumber,
        message: data.message,
        messageType: data.messageType,
        unRead_count: 0, // ensure unread stays 0 while viewing this room
        senderName: isGroup
          ? senderContactName == ""
            ? data?.sender_phoneNumber
            : senderContactName
          : data?.sender_name,
        actionName: "", // optional; keep "" unless you use action labels
      });
      // Explicitly reset unread count when receiving messages while on this screen
      try {
        updateUnreadCount(realm, String(currentRoomId), 0);
      } catch (e) {
        Logger.log("unread reset on receive error", e);
      }
      //setMessages((prev) => [{ type: "message", message: data }, ...prev]);
    } catch (e) {
      Logger.log("realm save receive error", e);
    }
    _scrollToBottom();
  };
  const _socketConnect = async (isGroup: boolean) => {
    let socket = getSocket();
    Logger.log("sssss", socket);
    if (socket == null || socket?.connected == false) {
      socket = await initSocket(`${SOCKET_URL}?userId=${userId}`);
      if (!isSocketConnected) {
        socket.on("connect", () => {
          Logger.log("Socket connected!");
          Logger.log("socket reconnect id in chat messages", socket.id);
          const data = {
            roomId: currentRoomId,
            roomType: route?.params?.isGroup
              ? "group"
              : isGroup
              ? "group"
              : "one-to-one",
          };
          Logger.log("akshay data", data);
          socket.emit("join_room", data);
          Logger.log("isGroupp", isGroup);
          saveData("localRoomData", data);
          setIsSocketConnected(true);
          setIsSocketInstanceChanged(true);
        });
      }
      socketRef.current = socket;
    } else {
      socketRef.current = socket;
      const data = {
        roomId: currentRoomId,
        roomType: route?.params?.participantDetails?.isGroup
          ? "group"
          : "one-to-one",
      };
      Logger.log("dataaaaa", data);
      saveData("localRoomData", data);
      setTimeout(() => {
        socket.emit("join_room", data);
      }, 50);
    }

    // Always attach event listeners to the current socket
    const attachEventListeners = (socketInstance: Socket) => {
      if (!socketInstance) return;

      // Remove existing listeners to avoid duplicates
      socketInstance.off("reconnect");
      socketInstance.off("connect_error");
      socketInstance.off("error");
      socketInstance.off("receive_messages");
      socketInstance.off("user_typing");
      socketInstance.off("user_notification");
      socketInstance.off("user_joined");
      socketInstance.off("messageSeenByUser");
      socketInstance.off("block_user_emit");

      socketInstance.on("reconnect", (attempt: any) => {
        console.log("✅ Reconnected on attempt:", attempt);
        // Re-attach event listeners after reconnection
        attachEventListeners(socketInstance);
      });

      socketInstance.on("connect_error", (err: any) => {
        Logger.log("❌ Connection error:", err.message);
      });

      socketInstance.on("error", (err: any) => {
        Logger.log("⚠️ Socket error from server:", err);
      });

      socketInstance.on("receive_messages", handleReceiveMessage);

      socketInstance.on("user_typing", (data: any) => {
        Logger.log("typing", data);
        setIsTyping(true);
      });
      socketInstance.on("userStopTyping", (data: any) => {
        Logger.log("stopTyping", data);
        setIsTyping(false);
      });
      socketInstance.on("user_notification", async (data: any) => {
        Logger.log("user_notification", data);

        if (data?.roomId == currentRoomId) {
          if (data?.isGroup || isGroup) {
            if (data.messageType == "removed" && data.actionId == userId) {
              try {
                deleteChatRoom(realm, String(currentRoomId));
              } catch (e) {
                Logger.log("delete chatroom error", e);
              }
              Utility.sharedInstance.showToast(
                "You have been removed by group admin"
              );
              navigation.goBack();
            }
            if (data.messageType == "left" && data?.actionId != userId) {
              const chatRoom = getChatRoomById(realm, currentRoomId);
              const roomDetails = chatRoom?.roomDetails as any;

              Logger.log("actionId", data?.actionId);
              Logger.log("roomDetails?.created_by", roomDetails?.created_by);
              if (data?.actionId == roomDetails?.created_by) {
                try {
                  deleteChatRoom(realm, String(currentRoomId));
                  setIsNotificationReceived(true);
                  navigation.goBack();
                } catch (e) {
                  Logger.log("delete chatroom error", e);
                }
              }
            }

            if (
              data.messageType == "added" ||
              data.messageType == "left" ||
              data.messageType == "removed"
            ) {
              const contactName = await _getContactName(
                data?.receiverPhoneNumber
              );
              const senderContactName = await _getSenderContactName(
                data?.sender_phoneNumber ?? data?.receiverPhoneNumber
              );
              const existing = realm.objectForPrimaryKey(
                "Message",
                String(data?.localId)
              );
              Logger.log("existing checking", existing);
              if (!existing) {
                const newMessage = {
                  localId: data?.localId,
                  roomId: currentRoomId,
                  sender_name:
                    senderContactName == ""
                      ? data?.sender_phoneNumber
                      : senderContactName,
                  roomName: data?.roomName,
                  sender_phoneNumber: data?.sender_phoneNumber,
                  senderId: data?.userId ?? data?.senderId,
                  message: data?.message,
                  messageType: data?.messageType,
                  addedTo_name:
                    contactName == "" ? data?.receiverPhoneNumber : contactName,
                  send_timeStamp: data?.send_timeStamp, // In seconds
                  seen_details: [],
                };
                data?.senderId == user?._id
                  ? null
                  : upsertMessage(realm, newMessage);
              }
              updateChatRoomMessage(realm, currentRoomId, {
                lastMessageTime: data?.send_timeStamp,
                senderId: data?.userId ?? data?.senderId,
                message: data?.message,
                sender_phoneNumber: data?.sender_phoneNumber,
                messageType: data?.messageType,
                unRead_count: 0,
                senderName: data?.sender_name || "",
                actionName: data?.isGroup
                  ? contactName == ""
                    ? data?.receiverPhoneNumber
                    : contactName
                  : "",
              });
            }
          } else {
            if (data?.messageType == "online" && data?.senderId != userId) {
              setUserOnlineStatus(true);
              // setMessages((prev) =>
              //   prev.map((msg) =>
              //     msg.type === "message" && msg.message.localId
              //       ? {
              //           ...msg,
              //           message: {
              //             ...msg.message,
              //             seen_details: msg.message.seen_details.map((d: any) =>
              //               d.participantId === data?.senderId &&
              //               d.status === "un_delivered"
              //                 ? { ...d, status: "delivered" }
              //                 : d
              //             ),
              //           },
              //         }
              //       : msg
              //   )
              // );
              // Persist delivered in Realm for my messages in this room only (never downgrades seen)
              // try {
              //   markDeliveredInRoomForRecipient(
              //     realm,
              //     String(roomId),
              //     String(data?.senderId),
              //     String(userId)
              //   );
              // } catch (e) {
              //   Logger.log("realm update delivered error", e);
              // }
            }
            if (data.messageType == "offline" && data?.senderId != userId) {
              setUserOnlineStatus(false);
            }
            if (data.messageType == "left") {
              try {
                setPanicStatus(true);
                //deleteChatRoom(realm, String(roomId));
              } catch (e) {
                Logger.log("delete chatroom error", e);
              }
            }
          }
        }
      });

      socketInstance.on("user_joined", (data: any) => {
        Logger.log("user_joined", data);
        if (data.roomId === currentRoomId) {
          Logger.log("isGroup", isGroup);

          try {
            // Bulk mark all messages in this room as seen for the joining user
            // markAllSeenInRoomForUser(
            //   realm,
            //   String(currentRoomId),
            //   String(data?.joinedBy)
            // );
            updateMessageStatus({
              realm,
              roomId: currentRoomId,
              participantId: data?.joinedBy,
              newStatus: "seen",
            });

            // Force refresh of messages to update seen status in UI
            setRefreshKey((prev) => prev + 1);
          } catch (e) {
            Logger.log("bulk mark seen error", e);
          }

          // // Persist seen status to Realm for all messages in this room
          // try {
          //   realm.write(() => {
          //     const realmMessages: any = realm
          //       .objects("Message")
          //       .filtered("roomId == $0", roomId);

          //     realmMessages.forEach((m: any) => {
          //       if (Array.isArray(m.seen_details)) {
          //         Logger.log("m.seen_details", m.seen_details);
          //         const updated = m.seen_details.map((d: any) =>
          //           d?.participantId === data?.joinedBy
          //             ? { ...d, status: "seen" }
          //             : d
          //         );
          //         // assign back to trigger Realm update
          //         m.seen_details = updated as any;
          //       }
          //     });
          //   });
          // } catch (e) {
          //   Logger.log("realm update seen_details error", e);
          // }
        }
      });
      Logger.log("socketInstance", socketInstance?.id);
      socketInstance.on("messageSeenByUser", handleSeen);
      socketInstance.on("block_user_emit", (data: any) => {
        Logger.log("block_user_emitttt", data);
        if (data?.messageType == "blocked") {
          setUserBlocked(true);
        }
        if (data?.messageType == "unblocked") {
          setUserBlocked(false);
        }
      });
    };

    // Attach event listeners to the current socket
    attachEventListeners(socket);
  };
  const handleSeen = (data: any) => {
    Logger.log("messageSeenByUser", data);
    //updateMessageStatus(data, data?.localId, data?.seenBy, "seen");
    // Persist seen status in Realm for this message/localId
    try {
      // In one-to-one chats we create the entry if missing; in groups we don't
      // markSeenByLocalId(
      //   realm,
      //   String(data?.localId),
      //   String(data?.seenBy),
      //   !isGroup
      // );
      try {
        updateMessageStatus({
          realm,
          roomId: data?.roomId,
          participantId: data?.seenBy,
          newStatus: "seen",
          localId: data?.localId,
        });

        // Force refresh of messages to update seen status in UI
        setRefreshKey((prev) => prev + 1);

        // markAllSeenInRoomForUser(
        //   realm,
        //   String(data?.roomId),
        //   String(data?.seenBy)
        // );
      } catch (e) {
        Logger.log("bulk mark seen error", e);
      }
    } catch (e) {
      Logger.log("realm update seen error", e);
    }
  };
  const _getGroupDetails = async (roomId: string) => {
    Logger.log("calling get group details", route);
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        `${ROOM_DETAILS}/${roomId}?participantId=${
          route?.params?.participantDetails?.isGroup ? "" : _id
        }`,
        undefined,
        false
      );
      Logger.log("group details response", res);
      if (res?.code == 200) {
        const existingRoom = realm.objectForPrimaryKey("ChatRoom", roomId);
        Logger.log("existingRoom", existingRoom);

        // if (existingRoom) {
        //   const roomDetails = existingRoom?.roomDetails as any;
        //   setUserOnlineStatus(
        //     roomDetails?.participant_list?.[0]?.participant_details
        //       ?.onlineStatus
        //   );
        // }
        if (res?.data?.uniqueId && res?.data?.uniqueId != "") {
          setPanicStatus(res?.data?.isGroup ? false : res?.panic_status);
          setUserBlocked(res?.user_details[0]?.isBlocked);
          setUserDetails(res?.user_details);
          setUserOnlineStatus(res?.participant_status);
          setIsGroup(res?.data?.isGroup);
          setGroupImage(res?.data?.image);
          setGroupName(res?.data?.groupName);
          _getParticipantList(roomId);
          setGroupDetails(res?.data);
          setTimeout(() => {
            _socketConnect(res?.data?.isGroup);
          }, 1000);
        } else {
          navigation.goBack();
        }
      }
    } catch (error) {
      const participantList = await getData("participantList");
      if (participantList) {
        setParticipantList(participantList);
      }
      Logger.log("error", error);
    }
  };
  const _getParticipantList = async (roomId: string) => {
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        `${PARTICIPANT_LIST}/${roomId}`,
        undefined,
        false
      );
      Logger.log("participant list response", res);
      if (res != undefined) {
        saveData("participantList", res?.data?.participant_list);
        setParticipantList(res?.data?.participant_list);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  // Load more messages - simplified with direct Realm query
  const loadMoreMessages = useCallback(async () => {
    if (isLoadingMore || !hasMoreMessages) return;

    setIsLoadingMore(true);
    try {
      const allMessages = Array.from(realmMessages);
      const newOffset = currentOffset + MESSAGES_PER_PAGE;

      // Check if we have more messages to load
      if (newOffset >= allMessages.length) {
        setHasMoreMessages(false);
      } else {
        setCurrentOffset(newOffset);
      }
    } catch (error) {
      Logger.log("Error loading more messages:", error);
      setHasMoreMessages(false);
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoadingMore, hasMoreMessages, currentOffset, realmMessages]);

  // Handle scroll to detect when near top (for older messages) - optimized
  const handleScroll = useCallback(
    (event: any) => {
      const { contentOffset } = event.nativeEvent;

      // Only check for loading more messages, don't update state unnecessarily
      const distanceFromTop = contentOffset.y;

      // Load more when we're within 100 pixels of the top
      if (distanceFromTop < 100 && hasMoreMessages && !isLoadingMore) {
        loadMoreMessages();
      }
    },
    [hasMoreMessages, isLoadingMore, loadMoreMessages]
  );

  // Initialize pagination state when realm messages change
  useEffect(() => {
    const allMessages = Array.from(realmMessages);
    const hasMore = allMessages.length > MESSAGES_PER_PAGE;
    setHasMoreMessages(hasMore);
  }, [realmMessages, MESSAGES_PER_PAGE]);

  const handleImagePickedVideo = async (
    pickerResult: DocumentPickerResponse[]
  ) => {
    const type = pickerResult?.[0].type?.includes("image") ? "image" : "video";
    Logger.log("pickerResult", pickerResult);
    setSelectedMedia(pickerResult);
    if (pickerResult.length > 10) {
      Alert.alert(
        "",
        "You can select up to 10 files at once. Please reduce the number of files and try again.",
        [{ text: "OK" }]
      );
      return;
    }
    setMultiPreviewVisible(true);
  };

  const _handleMultipleSend = async (dataWithDurations?: any[]) => {
    setPreviewVisible(false);
    setMultiPreviewVisible(false);

    // Use dataWithDurations if provided (from MultiMediaPreview), otherwise use selectedMedia
    const mediaToProcess = dataWithDurations || selectedMedia;

    // Check file sizes (25MB limit per file)
    const maxFileSize = 25 * 1024 * 1024; // 25MB in bytes
    const oversizedFiles = [];
    const normalFiles = [];

    try {
      // Check file sizes and separate them
      for (const file of mediaToProcess) {
        if (file.uri) {
          try {
            const stats = await RNFS.stat(file.uri);
            if (stats.size > maxFileSize) {
              oversizedFiles.push({
                ...file,
                name: file.name || "Unknown file",
                size: (stats.size / (1024 * 1024)).toFixed(2) + " MB",
              });
            } else {
              normalFiles.push(file);
            }
          } catch (error) {
            Logger.log("Error checking file size:", error);
            // If we can't check the size, treat as normal file
            normalFiles.push(file);
          }
        }
      }
      Logger.log("oversizedFiles", oversizedFiles);
      Logger.log("normalFiles", normalFiles);
      // Process oversized files (save locally without upload)
      if (oversizedFiles.length > 0) {
        await _handleOversizedFiles(oversizedFiles);
      }

      // Process normal files (upload them)
      if (normalFiles.length > 0) {
        const files = normalFiles.map((img: any) => ({
          uri: img.uri!,
          name: img.name ?? `file_${Date.now()}`,
          type: img.type,
          duration: img.duration, // Include duration if available
        }));
        addToChatAndQueue(files);
      }
    } catch (error) {
      Logger.log("Error in file validation:", error);
      Alert.alert(
        "Validation Error",
        "There was an error validating your files. Please try again.",
        [{ text: "OK" }]
      );
    }
  };

  const _handleOversizedFiles = async (oversizedFiles: any[]) => {
    try {
      const res = await NetworkManager?.networkManagerInstance?.get(
        UTC_NOW,
        undefined,
        false
      );
      const serverTime = res?.utc;
      saveData("serverTime", serverTime);
      for (const file of oversizedFiles) {
        const tempId = Date.now().toString() + Math.random();
        const savedPath = await Utility.sharedInstance.saveToHiSiren(
          file.uri,
          file.name,
          file.type.startsWith("image")
            ? "image"
            : file.type.startsWith("video")
            ? "video"
            : file.type.startsWith("audio")
            ? "voice"
            : "doc"
        );

        if (savedPath) {
          const encryptedMessage = encrypt(savedPath, chatKey);

          let seen_details: any[] = [];
          if (isGroup) {
            seen_details = participantList.map((p: any) => ({
              participantId: p?.participant_details?._id,
              status: "not_sending", // Special status for oversized files
              ack_status: false,
            }));
          } else {
            seen_details = [
              {
                participantId: _id,
                status: "not_sending", // Special status for oversized files
                ack_status: false,
              },
            ];
          }

          const localMessage = {
            localId: generateLocalId(),
            roomId: currentRoomId,
            mediaType: file.type,
            message: encryptedMessage,
            media_name: file.name,
            messageType: file.type.startsWith("image")
              ? "image"
              : file.type.startsWith("video")
              ? "video"
              : file.type.startsWith("audio")
              ? "voice"
              : "doc",
            senderId: userId,
            sender_phoneNumber: isGroup
              ? user?.countryCode + user?.phoneNumber
              : countryCode + phoneNumber,
            receiverPhoneNumber: isGroup
              ? user?.countryCode + user?.phoneNumber
              : countryCode + phoneNumber,
            sender_name: user?.name || receiverName,
            roomName: isGroup ? groupName : user?.name || receiverName,
            send_timeStamp: serverTime,
            uploadStatus: "not_sending", // Special status indicating file won't be uploaded
            isDownloaded: true,

            seen_details,
            ...(file.duration !== undefined && {
              media_duration: file?.duration?.toString() || "",
            }),
          };

          upsertMessage(realm, localMessage);
          Logger.log("Oversized file saved locally:", file.name);
        }
      }

      _scrollToBottom();
    } catch (error) {
      Logger.log("Error handling oversized files:", error);
    }
  };

  const _handleSend = async () => {
    setPreviewVisible(false);
    addToChatAndQueue([
      {
        uri: previewImage || "",
        name: fileName || "",
        type: fileType || "",
      },
    ]);
    _scrollToBottom();
  };
  const handleImagePicked = async (result: any) => {
    Logger.log("result", result);

    if (result) {
      setShowSendButton(true);
      setPreviewVisible(true);
      setPreviewImage(result.path);
      setFileType(result.mime);
      setFileName(result.filename);
    }
  };

  const handleDocumentPicked = async (result: any) => {
    Logger.log("result", result);

    const files = result.map((img: any) => ({
      uri: img.uri!,
      name: img.name ?? `file_${Date.now()}`,
      type: img.type,
    }));
    addToChatAndQueue(files);
  };

  const _stopAnyOngoingRecording = async () => {
    try {
      // Import the stopRecording function from audioUtils
      const { stopRecording } = require("../../utils/audioUtils");
      await stopRecording();
      Logger.log("Stopped any ongoing recording due to navigation");
    } catch (error) {
      // Only log error if it's not the "Recorder not started" error
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      if (
        !errorMessage.includes("Recorder not started") &&
        !errorMessage.includes("path is unavailable") &&
        !errorMessage.includes("Recorder not started or path is unavailable")
      ) {
        Logger.log("Error stopping recording:", error);
      } else {
        Logger.log("No active recording to stop - this is normal");
      }
    }
  };

  const _stopAnyOngoingAudioPlayback = async () => {
    try {
      // Import the stopPlayback function from audioUtils
      const { stopPlayback } = require("../../utils/audioUtils");
      await stopPlayback();
      Logger.log("Stopped any ongoing audio playback due to navigation");
    } catch (error) {
      Logger.log("Error stopping audio playback:", error);
    }
  };

  const _resetAudioPlayerState = async () => {
    try {
      // Use AudioPlayerProvider's stop function with reset=true to reset positions
      await stopAudioPlayer(true);
      Logger.log("Reset audio player state due to navigation");
    } catch (error) {
      Logger.log("Error resetting audio player state:", error);
    }
  };

  const _stopAllAudio = async () => {
    try {
      // Stop both recording and playback
      await _stopAnyOngoingRecording();
      await _stopAnyOngoingAudioPlayback();
      // Reset audio player state to clear UI
      await _resetAudioPlayerState();
      Logger.log(
        "Stopped all audio (recording and playback) and reset UI state due to navigation"
      );
    } catch (error) {
      Logger.log("Error stopping all audio:", error);
    }
  };

  const onStopRecording = (path: string, duration?: number) => {
    Logger.log("path", path, "duration", duration);
    let audioMimeType = "audio/m4a";
    let audioExtension = ".m4a";
    if (path.endsWith(".mp4")) {
      audioMimeType = "audio/mp4";
      audioExtension = ".mp4";
    }

    // setMessages((prev) => {
    //   return [{ type: "message", message: newMessage }, ...prev];
    // });
    addToChatAndQueue([
      {
        uri: path,
        name: `file_${Date.now()}${audioExtension}`,
        type: audioMimeType,
        duration: duration,
      },
    ]);
    _scrollToBottom();
  };

  const generateLocalId = () =>
    `${Date.now()}-${Math.floor(Math.random() * 100000)}`;

  const createRoom = async (roomId: any, chat_encryptedId: any) => {
    if (!userId) {
      Logger.log("Error: Current user has no _id");
      return;
    }

    const participantDetails = {
      _id: _id,
      name: name,
      countryCode: countryCode,
      phoneNumber: phoneNumber,
      onlineStatus: onlineStatus, // Default to true
      isDelete: false,
      image: image || "",
    };

    Logger.log("participantDetails", participantDetails);
    Logger.log("userId", userId);

    try {
      const room = await createOneOnOneRoom(
        realm,
        participantDetails,
        roomId,
        chat_encryptedId
      );
      Logger.log("room result:", room);

      if (room) {
        console.log("Created chat room:", room._id);
      } else {
        Logger.log("Room creation failed - room is null/undefined");
      }
    } catch (error) {
      Logger.log("Error in handleContactPress:", error);
    }
  };

  const sendMessage = async (text: string) => {
    const res = await NetworkManager?.networkManagerInstance?.get(
      UTC_NOW,
      undefined,
      false
    );
    Logger.log("utc now", res);
    setServerTime(res?.utc);
    saveData("serverTime", res?.utc);

    setIsNotificationReceived(false);
    keys.isNotificationReceived = false;
    if (text.trim()) {
      const exists = checkRoomExists(realm, roomId);
      if (!exists) {
        await createRoom(roomId, route?.params?.chat_encryptedId);
      }
      let seen_details: any[] = [];
      if (isGroup) {
        // group case: build seen_details for all participants
        seen_details = participantList.map((p: any) => ({
          participantId: p?.participant_details?._id,
          status: "pending", // Always start with pending, will be updated on ACK
          ack_status: false,
        }));
      } else {
        // one-to-one case
        seen_details = [
          {
            participantId: String(_id),
            status: "pending", // Always start with pending, will be updated on ACK
            ack_status: false,
          },
        ];
      }

      const encryptedMessage = encrypt(text, chatKey);

      const localId = generateLocalId();
      const newMessage: any = {
        localId: localId,
        roomId: currentRoomId,
        sender_name: user?.name || receiverName,
        roomName: isGroup ? groupName : user?.name || receiverName,
        senderId: userId,
        sender_phoneNumber: isGroup
          ? user?.countryCode + user?.phoneNumber
          : countryCode + phoneNumber,
        receiverPhoneNumber: user?.countryCode + user?.phoneNumber,
        message: encryptedMessage,
        isDownloaded: true,
        messageType: "text", // text,image,video,voice, doc, sticker
        send_timeStamp: Math.floor(Date.now() / 1000), // In seconds
        seen_details,
      };
      Logger.log(
        "Sending message with roomId:",
        currentRoomId,
        "Message:",
        newMessage
      );
      const socketMessage: any = {
        chatkeyId: route?.params?.chat_encryptedId,
        localId: localId,
        roomId: currentRoomId,
        receiverPhoneNumber: user?.countryCode + user?.phoneNumber,
        sender_phoneNumber: user?.countryCode + user?.phoneNumber,
        sender_name: user?.name || receiverName,
        roomName: isGroup ? groupName : user?.name || receiverName,
        senderId: userId,
        message: encryptedMessage,
        messageType: "text",
        media_duration: "",
        isDownloaded: true,
        isForwarded: false,
        seen_details: seen_details.map((item) => {
          return { ...item, status: "un_delivered", ack_status: false };
        }),
        // text,image,video,voice, doc, sticker
      };
      Logger.log("socketMessage", socketMessage);
      if (isConnected) {
        // First save message with pending status
        try {
          const dbMessage = {
            ...newMessage,
            send_timeStamp: res?.utc,
          };
          upsertMessage(realm, dbMessage);
          updateChatRoomMessage(realm, currentRoomId, {
            lastMessageTime: res?.utc,
            senderId: userId,
            sender_phoneNumber: isGroup
              ? user?.countryCode + user?.phoneNumber
              : countryCode + phoneNumber,
            message: encryptedMessage,
            messageType: "text",
            unRead_count: 0, // for sender; receiver increments on their side
            senderName: user?.name || "",
            actionName: "", // optional; keep "" unless you use action labels
          });
        } catch (error) {
          Logger.log("Realm write error:", error);
        }

        // Set up ACK timeout
        const ackTimeout = setTimeout(() => {
          // If no ACK received within 10 seconds, message stays in pending status
          Logger.log("No ACK received for message:", localId);
          // Message will be automatically detected and resent when app restarts
        }, 10000); // 10 second timeout
        const currentSocket = getSocket();
        Logger.log("socket id on emit", currentSocket?.id);
        currentSocket?.emit("send_messages", socketMessage, (ack: any) => {
          Logger.log("ack", ack);
          // Clear timeout since we got ACK
          clearTimeout(ackTimeout);

          // Update message status from pending to un_delivered
          try {
            const message = realm.objectForPrimaryKey("Message", localId);
            if (message) {
              realm.write(() => {
                // Update seen_details status from pending to un_delivered
                const seenDetails = message.seen_details as any[];
                const updatedSeenDetails = seenDetails.map((detail: any) => ({
                  ...detail,
                  status:
                    detail.status === "pending"
                      ? "un_delivered"
                      : detail.status,
                  ack_status: false,
                }));
                message.seen_details = updatedSeenDetails as any;
              });
            }
          } catch (error) {
            Logger.log("Error updating message status after ACK:", error);
          }
        });
      } else {
        upsertMessage(realm, newMessage);
        updateChatRoomMessage(realm, currentRoomId, {
          lastMessageTime: res?.utc,
          senderId: userId,
          sender_phoneNumber: isGroup
            ? user?.countryCode + user?.phoneNumber
            : countryCode + phoneNumber,
          message: encryptedMessage,
          messageType: "text",
          unRead_count: 0, // for sender; receiver increments on their side
          senderName: user?.name || "",
          actionName: "", // optional; keep "" unless you use action labels
        });
        pendingMessagesRef.current.push({
          type: "message",
          message: newMessage,
        });
      }

      _scrollToBottom();
    }
  };

  const _scrollToBottom = () => {
    flatListRef?.current?.scrollToOffset({ offset: 0, animated: false });
  };

  // Queue to track pending uploads
  let uploadQueue: any[] = [];
  let isUploading = false;

  const addToChatAndQueue = async (
    files: { uri: string; name: string; type: string; duration?: number }[]
  ) => {
    Logger.log("files", files);

    const res = await NetworkManager?.networkManagerInstance?.get(
      UTC_NOW,
      undefined,
      false
    );
    Logger.log("utc now", res);
    setServerTime(res?.utc);
    saveData("serverTime", res?.utc);
    const exists = checkRoomExists(realm, currentRoomId);
    if (!exists) {
      await createRoom(currentRoomId, route?.params?.chat_encryptedId);
    }
    const newMessages = files.map((file) => {
      const encryptedMessage = encrypt(file.uri, chatKey);
      return {
        localId: generateLocalId(),
        roomId: currentRoomId,
        mediaType: file.type,
        message: encryptedMessage, // local path
        media_name: file.name,
        messageType: file.type.startsWith("image")
          ? "image"
          : file.type.startsWith("video")
          ? "video"
          : file.type.startsWith("audio")
          ? "voice"
          : "doc",
        senderId: userId,
        sender_phoneNumber: isGroup
          ? user?.countryCode + user?.phoneNumber
          : countryCode + phoneNumber,
        receiverPhoneNumber: isGroup
          ? user?.countryCode + user?.phoneNumber
          : countryCode + phoneNumber,
        sender_name: user?.name || receiverName,
        roomName: isGroup ? groupName : user?.name || receiverName,
        send_timeStamp: res?.utc,
        uploadStatus: "uploading", // show loader,
        isDownloaded: true,
        ...(file.duration !== undefined && {
          media_duration: file?.duration?.toString() || "",
        }),
      };
    });

    _scrollToBottom();

    // Add to upload queue
    uploadQueue.push(
      ...newMessages.map((m: any, i: number) => ({ ...m, file: files[i] }))
    );

    // Start uploader if not running
    if (!isUploading) processQueue();
    //if (!isUploading) startUploads();
  };
  const startUploads = () => {
    if (isUploading) return;
    isUploading = true;

    // Snapshot the queue then clear it, so we don't double-start
    const items = [...uploadQueue];
    uploadQueue.length = 0;
    Logger.log("items", items);
    // Launch all uploads simultaneously
    Promise.all(items.map((item) => uploadSingleItem(item))).finally(() => {
      isUploading = false;
    });
  };

  const processQueue = async () => {
    if (uploadQueue.length === 0) {
      isUploading = false;
      return;
    }
    isUploading = true;
    let seen_details: any[] = [];

    if (isGroup) {
      // group case: build seen_details for all participants
      seen_details = participantList.map((p: any) => ({
        participantId: p?.participant_details?._id,
        status: "pending", // Always start with pending, will be updated on ACK
        ack_status: false,
      }));
    } else {
      // one-to-one case
      seen_details = [
        {
          participantId: _id,
          status: "pending", // Always start with pending, will be updated on ACK
          ack_status: false,
        },
      ];
    }
    const item = uploadQueue.shift();
    const savedPath = await Utility.sharedInstance.saveToHiSiren(
      item.file.uri,
      item.file.name,
      item.messageType
    );
    Logger.log("savedPath", savedPath);
    if (savedPath == undefined) {
      return;
    }
    const localMessage = {
      ...item,
      message: encrypt(savedPath, chatKey),
      uploadStatus: "uploading",
      isDownloaded: true,
      seen_details,
    };
    upsertMessage(realm, localMessage);
    try {
      // Upload file
      const uploadedPath = await uploadChatMedia({
        fileUri: item.file.uri,
        fileName: item.file.name,
        fileType: item.file.type,
        mediaType: item.file.type.startsWith("image")
          ? "images"
          : item.file.type.startsWith("video")
          ? "videos"
          : item.file.type.startsWith("audio")
          ? "audios"
          : "documents",
        type: isGroup ? "group" : "single",
        roomId: currentRoomId,
        userId: userId,
      });

      if (!uploadedPath) throw new Error("Upload failed");

      const encryptedMessage = encrypt(uploadedPath, chatKey);

      const finalMessage = {
        ...item,
        message: encrypt(savedPath, chatKey),
        uploadStatus: "done",
        isDownloaded: true,

        seen_details,
      };
      realm.write(() => {
        const message = realm.objectForPrimaryKey("Message", item?.localId);
        if (message) {
          message.uploadStatus = "done";
          message.isDownloaded = true;
          message.seen_details = seen_details;
        }
      });
      const SocketMessage = {
        ...item,
        chatkeyId: route?.params?.chat_encryptedId,
        message: encryptedMessage,
        uploadStatus: "done",
        receiverPhoneNumber: user?.countryCode + user?.phoneNumber,
        sender_phoneNumber: user?.countryCode + user?.phoneNumber,
        isDownloaded: false,
        isForwarded: false,

        seen_details: seen_details.map((item) => {
          return { ...item, status: "un_delivered" };
        }),
      };

      if (isConnected) {
        // Set up ACK timeout
        const ackTimeout = setTimeout(() => {
          // If no ACK received within 10 seconds, message stays in pending status
          Logger.log("No ACK received for media message:", item.localId);
          // Message will be automatically detected and resent when app restarts
        }, 10000); // 10 second timeout

        // Emit via socket
        const currentSocket = getSocket();
        currentSocket?.emit(
          "send_messages",
          {
            ...SocketMessage,
          },
          (ack: any) => {
            Logger.log("ack", ack);
            // Clear timeout since we got ACK
            clearTimeout(ackTimeout);

            // Update message status from pending to un_delivered
            try {
              const message = realm.objectForPrimaryKey(
                "Message",
                item.localId
              );
              if (message) {
                realm.write(() => {
                  // Update seen_details status from pending to un_delivered
                  const seenDetails = message.seen_details as any[];
                  const updatedSeenDetails = seenDetails.map((detail: any) => ({
                    ...detail,
                    status:
                      detail.status === "pending"
                        ? "un_delivered"
                        : detail.status,
                    ack_status: true,
                  }));
                  message.seen_details = updatedSeenDetails as any;
                });
              }
            } catch (error) {
              Logger.log(
                "Error updating media message status after ACK:",
                error
              );
            }
          }
        );
      } else {
        // If not connected, add to pending messages for later retry
        pendingMessagesRef.current.push({
          type: "message",
          message: finalMessage,
        });
      }

      const updateMessage = {
        ...finalMessage,
        lastMessageTime: item.send_timeStamp,
        unRead_count: 0,
        senderName: user?.name || "",
        actionName: "",
        sender_phoneNumber: isGroup
          ? user?.countryCode + user?.phoneNumber
          : countryCode + phoneNumber,
      };
      updateChatRoomMessage(realm, currentRoomId, {
        ...updateMessage,
      });
      // // Update in UI (replace temp)
      Logger.log("itemmmmmmmm", item);
    } catch (err) {
      Logger.log("Upload error", err);
      // Optional: mark as failed
    }

    // Continue next
    processQueue();
  };

  // Helper: upload and send ONE item
  const uploadSingleItem = async (item: any) => {
    Logger.log("uploadSingleItem", item);
    try {
      // build seen_details once per file
      const seen_details = isGroup
        ? participantList.map((p: any) => ({
            participantId: p?.participant_details?._id,
            status: "pending",
            ack_status: false,
          }))
        : [
            {
              participantId: _id,
              status: "pending",
              ack_status: false,
            },
          ];

      const savedPath = await Utility.sharedInstance.saveToHiSiren(
        item.file.uri,
        item.file.name,
        item.messageType
      );
      if (!savedPath) return;

      const localMessage = {
        ...item,
        message: encrypt(savedPath, chatKey),
        uploadStatus: "uploading",
        isDownloaded: true,
        seen_details,
      };
      upsertMessage(realm, localMessage);

      // ---- Upload to server ----
      const uploadedPath = await uploadChatMedia({
        fileUri: item.file.uri,
        fileName: item.file.name,
        fileType: item.file.type,
        mediaType: item.file.type.startsWith("image")
          ? "images"
          : item.file.type.startsWith("video")
          ? "videos"
          : item.file.type.startsWith("audio")
          ? "audios"
          : "documents",
        type: isGroup ? "group" : "single",
        roomId,
        userId,
      });
      Logger.log("uploadedPath", uploadedPath);
      if (!uploadedPath) throw new Error("Upload failed");

      const encryptedMessage = encrypt(uploadedPath, chatKey);

      // Update Realm
      realm.write(() => {
        const message = realm.objectForPrimaryKey("Message", item.localId);
        if (message) {
          message.uploadStatus = "done";
          message.isDownloaded = true;
          message.seen_details = seen_details;
        }
      });

      const SocketMessage = {
        ...item,
        chatkeyId: route?.params?.chat_encryptedId,
        message: encryptedMessage,
        uploadStatus: "done",
        receiverPhoneNumber: user?.countryCode + user?.phoneNumber,
        sender_phoneNumber: user?.countryCode + user?.phoneNumber,
        isDownloaded: false,
        isForwarded: false,
        seen_details: seen_details.map((d) => ({
          ...d,
          status: "un_delivered",
        })),
      };

      if (isConnected) {
        const ackTimeout = setTimeout(() => {
          Logger.log("No ACK for media:", item.localId);
        }, 10000);

        const currentSocket = getSocket();
        currentSocket?.emit("send_messages", SocketMessage, (ack: any) => {
          clearTimeout(ackTimeout);
          try {
            const msg = realm.objectForPrimaryKey("Message", item.localId);
            if (msg) {
              realm.write(() => {
                msg.seen_details = (msg.seen_details as any[]).map(
                  (det: any) => ({
                    ...det,
                    status:
                      det.status === "pending" ? "un_delivered" : det.status,
                    ack_status: true,
                  })
                );
              });
            }
          } catch (err) {
            Logger.log("ACK update error:", err);
          }
        });
      } else {
        pendingMessagesRef.current.push({
          type: "message",
          message: localMessage,
        });
      }

      updateChatRoomMessage(realm, currentRoomId, {
        ...localMessage,

        lastMessageTime: item.send_timeStamp,
        unRead_count: 0,
        senderName: user?.name || "",
        actionName: "",
        sender_phoneNumber: isGroup
          ? user?.countryCode + user?.phoneNumber
          : countryCode + phoneNumber,
      });
    } catch (err) {
      Logger.log("Upload error:", err);
    }
  };

  const onPressMedia = (url: string, fileType: string) => {
    setShowSendButton(false);
    setPreviewVisible(true);
    setPreviewImage(url);
    setFileType(fileType);
  };

  const _blockUser = async (blockStaus: boolean) => {
    setIsBlocked(!blockStaus);
    const payload = {
      senderId: userId,
      receiverId: _id,
      roomId: currentRoomId,
      messageType: !blockStaus ? "blocked" : "unblocked",
    };
    Logger.log("block_user", payload);

    const queryparams = {
      participantId: _id,
      isBlocked: !blockStaus,
      roomId: currentRoomId,
    };
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        `${addQueryParamsToUrl(BLOCK_UNBLOCK, queryparams)}`,
        undefined,
        false
      );
      Logger.log("block user response", res);
      updateParticipantDetails(realm, roomId, _id, {
        isBlocked: !blockStaus,
      });
      if (res != undefined) {
        // Update participant blocked status in Realm using the common function

        const currentSocket = getSocket();
        currentSocket?.emit("block_user", payload);
        //_getGroupDetails(roomId);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  const toggleSelect = (message: any) => {
    setSelectedIds((prevSelected) => {
      let updatedSelected;
      if (prevSelected.includes(message.message)) {
        updatedSelected = prevSelected.filter(
          (msgId) => msgId !== message.message
        );
      } else {
        updatedSelected = [...prevSelected, message.message];
      }

      // update text-type check immediately
      selectedMesageTextType(updatedSelected);

      setChatSelectionHeader(updatedSelected.length > 0);

      return updatedSelected;
    });
    if (selectedMessages.length > 0) {
      const updatedSelectedMessages = selectedMessages.some(
        (m) => m.localId === message.localId
      )
        ? selectedMessages.filter((m) => m.localId !== message.localId)
        : [...selectedMessages, message];

      setSelectedMessages(updatedSelectedMessages);

      // Hide forward icon if ANY selected message has isDownloaded = false
      setCheckSelectMessageDownloaded(
        updatedSelectedMessages.every((m) => m.isDownloaded == true)
      );
    } else {
      console.log("Open message:", message.localId);
    }
  };

  const handleLongPress = (message: any) => {
    if (selectedIds.length === 0) {
      setSelectedMessages([message]);

      // Set forward icon visibility based on the first selected message
      setCheckSelectMessageDownloaded(message.isDownloaded == true);

      setSelectedIds(() => {
        const updated = [message.message];
        selectedMesageTextType(updated);
        setChatSelectionHeader(true);
        return updated;
      });
    }
  };

  const clearSelection = () => {
    setSelectedIds([]);
    setChatSelectionHeader(false);
  };

  const selectedMesageTextType = (updatedSelected: string[]) => {
    const textMessage = messages.filter((m) =>
      updatedSelected.includes(
        m.type === "message" && m.message.messageType === "text"
          ? m.message.message
          : ""
      )
    );
    setSelectedMessageAreText(textMessage.length === updatedSelected.length);
  };

  const deleteSelected = async () => {
    deleteMessageBottomSheetRef.current?.close();
    clearSelection();
    setChatSelectionHeader(false);

    const deletedMessages = [] as any;
    selectedMessages.forEach((item: any) => {
      deletedMessages.push({
        messageType: "delete_msg",
        localId: item.localId,
        roomId: currentRoomId,
        senderId: item.senderId,
        send_timeStamp: item.send_timeStamp,
        message: item.message,
        seen_details: item?.seen_details?.map((item: any) => {
          return { ...item, status: "un_delivered", ack_status: false };
        }),
      });
    });
    const ids = selectedMessages.map((m) => m.localId);
    const messages = selectedMessages.map((m) => m.message);
    deleteMessagesFromRealm(realm, ids);
    updateChatRoomAfterMessageDelete(realm, roomId, messages);
    Logger.log("deleted");
    try {
      Logger.log("deleted");
      const res = await NetworkManager?.networkManagerInstance?.put(
        DELETE_MESSAGE,
        deletedMessages,
        false
      );

      Logger.log("delete messages res", res);
    } catch (error) {
      Logger.log("delete error", error);
    }
  };

  const copySelectedMessage = () => {
    if (!checkSelectMessageAreText) {
      Utility.sharedInstance.showToast(
        "Multiple message type can't be copied!"
      );
      return;
    }
    const textMessage = messages.filter((m) =>
      selectedIds.includes(
        m.type === "message" && m.message.messageType === "text"
          ? m.message.message
          : ""
      )
    );
    const message = textMessage
      .map((msg) =>
        msg.type === "message" ? decrypt(msg.message.message, chatKey) : ""
      )
      .join("\n\n");
    copyToClipboard(message);
    clearSelection();
    setChatSelectionHeader(false);
  };

  const [checkSelectMessageAreText, setSelectedMessageAreText] =
    useState(false);

  const forwordSelectedMessage = () => {
    const selectedMessage = messages.filter((m) =>
      selectedIds.includes(
        m.type === "message" && m.message.messageType === "text"
          ? m.message.message
          : ""
      )
    );
    clearSelection();
    setChatSelectionHeader(false);
    const decryptedMessages = selectedMessages.map((msg) => {
      const chatKey = MasterDecrypt(route?.params?.chat_encryptedId);
      return {
        ...msg,
        plainText: decrypt(msg.message, chatKey),
      };
    });
    navigation.navigate(RouteNames.forwardmessage, {
      selectedMessage: decryptedMessages,
    });
  };

  const copyToClipboard = (message: string) => {
    Clipboard.setString(message);
    Utility.sharedInstance.showToast("Message Copied!");
  };

  const renderMessage = useCallback(
    ({
      item,
    }: {
      item:
        | { type: "message"; message: Message }
        | { type: "date"; _id: string };
    }) => (
      <TouchableOpacity
        onPressIn={() => setShowAttachmentPicker(false)}
        // disabled={
        //   item.type == "date" ||
        //   item.message.messageType == "added" ||
        //   item.message.messageType == "removed" ||
        //   item.message.messageType == "left"
        //     ? true
        //     : false
        // }
        onLongPress={() => {
          if (
            item.type == "date" ||
            item.message.messageType == "added" ||
            item.message.messageType == "removed" ||
            item.message.messageType == "left"
          )
            return;
          //  Alert.alert('okay');
          setChatSelectionHeader(true);
          handleLongPress(
            item.type === "message" && item.message ? item.message : ""
          );
          // setChatSelectionHeader(true)
        }}
        onPress={() => {
          if (selectedIds.length !== 0) {
            toggleSelect(
              item.type === "message" && item.message ? item.message : ""
            );
          } else {
            setChatSelectionHeader(false);
          }
        }}
        style={{
          backgroundColor:
            showChatSelectionHeader &&
            selectedIds.includes(
              item.type === "message" && item.message.message
                ? item.message.message
                : ""
            )
              ? "#F4EFFF"
              : "transparent",
        }}
      >
        <RenderMessages
          isGroup={isGroup}
          item={item}
          onLongPress={() => {
            if (
              item.type == "date" ||
              item.message.messageType == "added" ||
              item.message.messageType == "removed" ||
              item.message.messageType == "left"
            )
              return;
            //  Alert.alert('okay');
            item.type === "message" &&
              item.message.isDownloaded &&
              handleLongPress(
                item.type === "message" && item.message ? item.message : ""
              );
            // setChatSelectionHeader(true)
          }}
          serverTime={serverTime}
          chatKey={chatKey}
          isConnected={isConnected}
          onPressMedia={onPressMedia}
          displayName={
            item.type === "message" && (item.message as any).sender_phoneNumber
              ? contactNames[
                  (item.message as any).sender_phoneNumber.replace("+91", "")
                ]
              : undefined
          }
        />
      </TouchableOpacity>
    ),
    [
      isGroup,
      serverTime,
      chatKey,
      isConnected,
      onPressMedia,
      showChatSelectionHeader,
      selectedIds,
      handleLongPress,
      toggleSelect,
      setChatSelectionHeader,
    ]
  );

  // Memoized message list component for better performance
  const MessageList = useMemo(
    () => (
      <AppList
        key={`messages-${currentRoomId}`} // Force re-render when room changes
        data={messages}
        ref={flatListRef}
        ItemSeparatorComponent={() => <AppView style={{ height: 10 }} />}
        contentContainerStyle={styles.contentContainer}
        renderItem={renderMessage}
        inverted
        onScroll={handleScroll}
        scrollEventThrottle={16}
        initialNumToRender={10}
        maxToRenderPerBatch={5}
        windowSize={10}
        removeClippedSubviews={true}
        getItemLayout={(data, index) => ({
          length: 80, // Approximate item height
          offset: 80 * index,
          index,
        })}
        ListHeaderComponent={() =>
          isLoadingMore ? (
            <AppView style={{ padding: 20, alignItems: "center" }}>
              <ActivityIndicator size="small" color={theme.themeColor} />
            </AppView>
          ) : null
        }
      />
    ),
    [
      messages,
      renderMessage,
      handleScroll,
      isLoadingMore,
      theme.themeColor,
      currentRoomId,
    ]
  );
  let typingTimeout: any = null;
  const emitTyping = () => {
    const payload = {
      roomId: currentRoomId,
      typingBy: userId,
    };
    const currentSocket = getSocket();
    currentSocket?.emit("typing", payload);
    Logger.log("typingTimeout1", typingTimeout);
    clearTimeout(typingTimeout);
    typingTimeout = setTimeout(() => {
      Logger.log("typingTimeout2", typingTimeout);
      currentSocket.emit("stopTyping", { roomId: currentRoomId, userId });
    }, 2000); // 2 sec after user stops typing
  };

  // useRef(
  //   Utility.debounce(() => {
  //     const payload = {
  //       roomId: currentRoomId,
  //       typingBy: userId,
  //     };
  //     const currentSocket = getSocket();
  //     currentSocket?.emit("typing", payload);
  //   }, 1000) // Debounce typing events by 1 second
  // ).current;

  return (
    <AppSafeArea style={{ flex: 1, backgroundColor: theme.white }}>
      <TouchableOpacity
        activeOpacity={1}
        onPress={() => setShowAttachmentPicker(false)}
      >
        <ImageBackground
          source={homeBG}
          style={{
            width: phoneWidth,
            height: phoeHeight,
            backgroundColor: theme.white,
            right: 0,
          }}
        >
          {!showChatSelectionHeader ? (
            <ChatHeader
              navigation={navigation}
              groupId={roomId}
              onPressBlock={() => _blockUser(isBlocked)}
              creaded_by={groupDetails?.created_by}
              roomDetails={route?.params?.participantDetails}
              isTyping={isTyping}
              onPressBack={() => {
                //setChatroomId(roomId);
                navigation.goBack();
                //reset(RouteNames.bottomTab);
              }}
              name={
                isGroup ? groupName : displayName ? displayName : phoneNumber
              }
              onlineStatus={userOnlineStatus}
              profileImage={isGroup ? groupImage : image}
              isGroup={isGroup}
            />
          ) : (
            <ChatSelectionHeader
              onPressBack={() => setChatSelectionHeader(false)}
              onPressDeleteChat={() =>
                deleteMessageBottomSheetRef.current?.open()
              }
              isForwardVisible={checkSelectMessageDownloaded}
              isCopyVisible={checkSelectMessageAreText}
              onPressCopyChat={() => copySelectedMessage()}
              onPressforwordChat={() => forwordSelectedMessage()}
            />
          )}

          <KeyboardAvoidingView
            behavior="padding"
            keyboardVerticalOffset={headerHeight}
            style={{ flex: 1 }}
          >
            <AppView style={styles.messagesContainer}>
              {isInitializing ? (
                <AppView
                  style={{
                    flex: 1,
                    justifyContent: "center",
                    alignItems: "center",
                  }}
                >
                  <ActivityIndicator size="large" color={theme.themeColor} />
                </AppView>
              ) : (
                MessageList
              )}
            </AppView>

            {isBlocked || userBlocked || panicStatus ? null : (
              <ChatTextInput
                onFocus={() => setShowAttachmentPicker(false)}
                showAttachmentPicker={showAttachmentPicker}
                onPressAttachment={() =>
                  setShowAttachmentPicker(!showAttachmentPicker)
                }
                sendMessage={sendMessage}
                onChangeText={(text: string) => emitTyping()}
                handleImagePickedVideo={handleImagePickedVideo}
                handleImagePicked={handleImagePicked}
                handleDocumentPicked={handleDocumentPicked}
                onStopRecording={onStopRecording}
              />
            )}
          </KeyboardAvoidingView>
        </ImageBackground>
        <MultiMediaPreview
          visible={multiPreviewVisible}
          data={selectedMedia}
          onClose={() => setMultiPreviewVisible(false)}
          onSend={_handleMultipleSend}
        />
        <Preview
          visible={previewVisible}
          imageUri={previewImage}
          onClose={() => setPreviewVisible(false)}
          onSend={_handleSend}
          isChatMessage={showSendButton}
          type={fileType || ""}
        />
      </TouchableOpacity>
      <ConfirmBottomSheet
        height={250}
        ref={deleteMessageBottomSheetRef}
        onYes={() => {
          deleteSelected();
        }}
        title="Delete Messages?"
        onNo={() => {}}
      />
    </AppSafeArea>
  );
};

export default ChatMessages;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  messagesContainer: {
    //flex: isIOS ? 0.9 : 1,
    flex: 0.99,
    padding: 10,
    paddingBottom: 20,
    //paddingBottom: 50,
  },
  contentContainer: {
    flexGrow: 1,
    marginHorizontal: 5,
    paddingBottom: 0,
    marginBottom: 0, // Prevent extra padding at bottom
  },
  messageContainer: {
    maxWidth: "80%",
    padding: 10,
    borderRadius: 20,
  },
  imageContainer: {
    borderRadius: 10,
    //overflow: 'hidden',
  },
  image: {
    width: 150,
    height: 150,
    borderRadius: 10,
  },
  sentMessage: {
    alignSelf: "flex-end",
    backgroundColor: "#E9DFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 0,
  },
  receivedMessage: {
    backgroundColor: "#FFFFFF",
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "#E9E4F3",
    borderTopLeftRadius: 0,
    borderTopRightRadius: 28,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: "#00000008",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },

  timestamp: {
    color: "#000",
    marginRight: 4,
  },
  inputContainer: {
    width: phoneWidth - 85,

    alignItems: "center",
    backgroundColor: "#FFFF",
    borderWidth: 1,
    borderColor: "#E2DFED",
    borderRadius: 8,
  },
  input: {
    flex: 1,
    padding: 10,

    marginRight: 10,
    maxHeight: 100,
  },
  attachmentButton: {
    marginRight: 10,
  },
  downloadIcon: {
    width: 18,
    height: 18,
    marginTop: 5,
    //marginRight: 10,
  },
  attachmentIcon: {
    width: 24,
    height: 24,
    marginRight: 10,
  },

  sendButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  blockedContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#fff",
  },
  blockedText: {
    color: "#000",
    fontSize: 16,
    fontWeight: "bold",
  },
});
