import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StatusBar,
  Alert,
  TouchableOpacity,
  AppState,
} from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import AuthNavigator from "../res/navigation/authNavigator";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Utility, {
  addQueryParamsToUrl,
  createNoMediaFile,
  decrypt,
  hideFolder,
  MasterDecrypt,
  requestContactsPermission,
} from "./utils/Utility";
import ParentNavigator from "../res/navigation/bottomTabNavigator";
import { enableScreens } from "react-native-screens";
enableScreens(false); // disable optimization to avoid RNCViewPager issues
import LoaderView from "../res/components/LoaderView";
import NetworkManager from "../res/Network/NetworkManager";
import { RouteNames } from "../res/navigation/routenames";
import {
  _retrieveData,
  _storeData,
  getData,
  removeData,
  saveData,
} from "./utils/storage";
import { asyncStorageKey, encryptionKey } from "./utils/constant";
import {
  _navigationOnTap,
  navigationRef,
  reset,
} from "../res/navigation/rootNavigation";
import { Logger, toBoolean, getContactName } from "../res/Helper";
import {
  DELIVERED_MSG,
  GENERATE_SESSION_TOKEN,
  GET_LOGOUT_SESSION_TIME,
  LOGOUT,
  REGENERATE_ACCESS_TOKEN,
  UPDATE_DB_DELIVERED_MSG,
  UPDATE_DB_SEEN_MSG,
} from "../res/Network/URL";
import "react-native-get-random-values";
import { Buffer } from "buffer";
import BootSplash from "react-native-bootsplash";
import messaging from "@react-native-firebase/messaging";
import isAndroid from "../res/Helper";
import NotificationService from "../res/services/NotificationService";

global.Buffer = global.Buffer || Buffer;
import { atob, btoa } from "react-native-quick-base64";
import useStore from "./zustand/store";
import Preview from "../res/components/Preview";
import { withImagePreview } from "../res/HOC/withImagePreview";
import { initDB } from "./Sqlite/initailizeDB";
global.atob = atob;
global.btoa = btoa;
import { useRealm } from "@realm/react";
import {
  deleteMessagesFromRealm,
  markAllSeenInRoomForUser,
  markDeliveredByLocalId,
  markSeenByLocalId,
  saveIncomingMessage,
  updateMessageStatus,
  upsertMessage,
} from "./realm/saveToRealm";
import { realmConfig } from "./realm/realm";
import { Realm } from "realm";
import {
  updateChatRoomMessage,
  getChatRoomById,
  createRoomForRecipient,
  createRoom,
  deleteChatRoom,
  getChatRoomsForUser,
  checkRoomForUserExists,
  updateChatRoomAfterMessageDelete,
} from "./realm/chatRoomUtils";
import { AudioPlayerProvider } from "../res/components/AudioPlayerProvider";
import { disconnectSocket, getSocket, initSocket } from "./utils/socket";
import { SOCKET_URL } from "../res/Network/URL";

const Stack = createNativeStackNavigator();
import { Socket } from "socket.io-client";
import { useAppVisibility } from "../res/hooks/useAppVisibility";
import { clearSession, isSessionExpired } from "./utils/sessionManager";
import { TouchableWithoutFeedback } from "@gorhom/bottom-sheet";
import keys, { MASTER_KEY } from "./utils/keys";
import useNetworkStatus from "../res/hooks/useNetworkStatus";
import Contacts from "react-native-contacts";
NetworkManager.networkManagerInstance = new NetworkManager();

const App = () => {
  const realm = useRealm();
  const [isLoading, setIsLoading] = useState(true);
  const [showProgressBar, setShowProgressBar] = useState(false);
  const [loginToken, setLoginToken] = useState(null);
  const {
    user,
    setUser,
    clearUser,
    setIsOnboardingCompleted,
    setIsNotificationReceived,
    setIsGroupNotificationReceived,
    setInitialRouteName,
    hasContactsPermission,
    setHasContactsPermission,
    isPickingMedia,
    setIsPickingMedia,
    isSocketInstanceChanged,
    setIsSocketInstanceChanged,
  } = useStore();
  const [previewVisible, setPreviewVisible] = React.useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [fileType, setFileType] = useState(null);
  const socketRef = (useRef < Socket) | (null > null);
  const { isForeground } = useAppVisibility();
  const isConnected = useNetworkStatus();
  const socket = getSocket();
  const userId = user?._id;
  const notificationService = NotificationService.getInstance();
  const appState = useRef(AppState.currentState);

  // useEffect(() => {
  //   Logger.log("is calling again");
  //   if (user?._id && NetworkManager.networkManagerInstance.token) {
  //     _initializeSocket(user._id);
  //   }
  // }, [user?._id, NetworkManager.networkManagerInstance.token]);

  useEffect(() => {
    getData("isPickingMedia").then(async (res) => {
      Logger.log("isPickingMediaaaa", res);
      //if (res == "true") return;
      if (!isForeground && socket) {
        setIsSocketInstanceChanged(false);
        Logger.log("App went to background - disconnecting socket");
        socket?.off();
        socket.io.opts.reconnection = false; // stop auto reconnect
        disconnectSocket();
      } else if (
        isForeground &&
        user?._id &&
        NetworkManager.networkManagerInstance.token
      ) {
        Logger.log("App came to foreground - checking socket connection");

        // Add a small delay to avoid rapid reconnection attempts

        try {
          const currentSocket = getSocket();
          if (!currentSocket || !currentSocket.connected) {
            Logger.log("Socket not connected - reinitializing");
            await _initializeSocket(user._id);

            Logger.log("Socket reconnected successfully on foreground");
          } else {
            Logger.log("Socket already connected on foreground");
          }
        } catch (error) {
          Logger.log("Socket reconnection failed on foreground:", error);
        }
      }
    });
  }, [isForeground, NetworkManager.networkManagerInstance.token, isConnected]);
  useEffect(() => {
    // Only delete Realm file in development or when needed
    // Commenting out to preserve chat rooms between app launches
    //Realm.deleteFile(realmConfig);

    getData("isOnboardingCompleted").then((res) => {
      console.log("isOnboardingCompleted", res);
      setIsOnboardingCompleted(res);
    });
    const init = async () => {};

    init().finally(async () => {
      await BootSplash.hide({ fade: true });
      const permission = await requestContactsPermission();
      Logger.log("permission", permission);
      saveData("hasContactsPermission", JSON.stringify(permission));
      setHasContactsPermission(permission);
      setTimeout(() => {
        Utility.sharedInstance._checkPermission();
      }, 2000);
      console.log("BootSplash has been hidden successfully");
    });

    getToken();
    notificationListner();
    notificationService.initialize();

    //Test notification after 3 seconds
    // setInterval(() => {
    //   console.log("Testing local notification...");
    //   notificationService.testNotification();
    // }, 9000);

    return () => {};
  }, []);

  useEffect(() => {
    if (NetworkManager.networkManagerInstance.token) {
      const HEARTBEAT_INTERVAL = 10000; // 20 sec
      const sendHeartbeat = () => {
        const currentSocket = getSocket();
        if (currentSocket?.connected) {
          Logger.log("userId", userId);
          Logger.log("sendHeartbeat");
          currentSocket.emit("heartbeat", { userId: userId });
        }
      };
      // send immediately + schedule
      sendHeartbeat();
      const intervalId = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL);
      return () => clearInterval(intervalId);
    }
  }, [NetworkManager.networkManagerInstance.token]);

  // Re-attach socket events when socket changes
  useEffect(() => {
    Logger.log("isSocketInstanceChanged", isSocketInstanceChanged);
    const currentSocket = getSocket();
    Logger.log("currentSocket", currentSocket);

    if (isSocketInstanceChanged && currentSocket && currentSocket.connected) {
      Logger.log(
        "Setting up App.js socket events for socket:",
        currentSocket.id
      );

      currentSocket.on("connect", async () => {
        Logger.log("Socket connected successfully!", currentSocket.id);
        const isLocalRoomData = await getData("localRoomData");
        Logger.log("isLocalRoomData", isLocalRoomData);
        if (isLocalRoomData?.roomId) {
          setTimeout(() => {
            const socket = getSocket(); // Get current socket at emit time
            socket?.emit("join_room", isLocalRoomData);
          }, 50);
        }
      });

      currentSocket.on("reconnect", (attemptNumber) => {
        Logger.log("Socket reconnected after", attemptNumber, "attempts");
      });

      currentSocket.on("reconnect_failed", () => {
        Logger.log("Socket reconnection failed - will retry on network change");
      });

      currentSocket.on("connect_error", (err) => {
        Logger.log("Socket connection error:", err.message);
      });

      currentSocket.on("disconnect", (reason) => {
        Logger.log("Socket disconnected. Reason:", reason);
        if (
          reason === "io server disconnect" ||
          reason === "io client disconnect"
        ) {
          // Server disconnected or client disconnected - don't auto reconnect
          Logger.log("Socket disconnected by server or client");
        }
      });

      currentSocket.on("error", (err) => {
        Logger.log("Socket error from server:", err);
      });
      currentSocket.on("missedMessages", (data) => {
        Logger.log("missedMessages", data);
        missedMessages(data, currentSocket);
      });
      const data = {
        roomId: userId,
      };
      //socket.emit("join_global_room", data);
      currentSocket.on("user_global_notification_for_seen_msg", (data) => {
        try {
          updateMessageStatus({
            realm,
            roomId: data?.roomId,
            participantId: data?.seenBy,
            newStatus: "seen",
          });
          // Bulk mark all messages in this room as seen for the joining user
          // markAllSeenInRoomForUser(
          //   realm,
          //   String(data?.roomId),
          //   String(data?.seenBy)
          // );
        } catch (e) {
          Logger.log("bulk mark seen error", e);
        }
        Logger.log("user_global_notification_for_seen_msg", data);
        _updateDBSeenMsg(data);
      });

      currentSocket.on("user_global_notification", async (data, ackData) => {
        if (ackData) ackData({ status: "ok" });
        if (data?.type == "profile_update") {
          updateParticipantDetails(realm, data?._id, data?.details?.userId, {
            image: data?.details?.image,
          });
        }
        Logger.log("user_global_notification", data, ackData);
        const skipTypes = [
          "text",
          "image",
          "video",
          "voice",
          "doc",
          "added",
          "left",
          "removed",
        ];

        if (
          ["text", "image", "video", "voice", "doc"].includes(data?.messageType)
        ) {
          currentSocket?.emit("ack_global_messages", data);
        }
        try {
          if (data?.isGroup) {
            if (data?.messageType == "delete_msg") {
              const ids = [data?.localId];
              const messageId = [data?.message];
              deleteMessagesFromRealm(realm, ids);
              updateChatRoomAfterMessageDelete(realm, data?.roomId, messageId);
            } else {
              if (skipTypes.includes(data?.messageType)) {
                _handleGroupRoom(data);
              }
            }
          } else {
            if (data?.messageType == "delete_msg") {
              Logger.log("delete_msg", data);
              const ids = [data?.localId];
              const messageId = [data?.message];
              deleteMessagesFromRealm(realm, ids);
              Logger.log("updaiting chatroom", data?.roomId, messageId);
              updateChatRoomAfterMessageDelete(realm, data?.roomId, messageId);
            }
            if (data?.messageType == "left") {
              //Logger.log("delete chatroom by admin", data?.roomId);
              //deleteChatRoom(realm, data?.roomId);
              //setIsNotificationReceived(true);
            }
            if (skipTypes.includes(data?.messageType)) {
              _createRoom(data);
            }
          }
        } catch (e) {
          Logger.log("user_global_notification error", e);
        }
      });

      currentSocket.on("ack_user_global_receiver", (data) => {
        Logger.log("ack_user_global_receiver", data);

        if (data?.isGroup) {
          if (data?.actionId == userId && data?.messageType == "left") {
            return;
          }

          const {
            roomId,
            messageType,
            message,
            actionId,
            localId,
            toId,
            sender_name,
            userId,
            send_timeStamp,
            seen_details,
            addedTo_name,
          } = data;
          const skipTypes = [
            "added",
            "removed",
            "online",
            "offline",
            "profile_update",
          ];
          if (skipTypes.includes(data?.messageType)) return;
          if (messageType == "left") {
            const newMessage = {
              localId: localId,
              roomId: roomId,
              sender_name: sender_name,
              roomName: "",
              sender_phoneNumber:
                data?.sender_phoneNumber ?? data?.receiverPhoneNumber,
              senderId: toId,
              message: message,
              addedTo_name: addedTo_name,
              messageType: messageType, // text,image,video,voice, doc, sticker
              send_timeStamp: send_timeStamp, // In seconds
              seen_details: [],
            };
            upsertMessage(realm, newMessage);
            const chatRoom = getChatRoomById(realm, roomId);
            const currentUnread =
              chatRoom?.roomDetails?.message_details?.unRead_count || 0;
            updateChatRoomMessage(realm, roomId, {
              lastMessageTime: send_timeStamp,
              senderId: toId,
              message: message,
              sender_phoneNumber:
                data?.sender_phoneNumber ?? data?.receiverPhoneNumber,
              messageType: messageType,
              unRead_count: currentUnread + 1,
              senderName: sender_name || "",
              actionName: addedTo_name,
            });
          }
        }
        const skipTypes = ["text", "image", "video", "voice", "doc"];

        if (skipTypes.includes(data?.messageType)) {
          _updateDBDeliveredMsg(data);

          updateMessageStatus({
            realm,
            roomId: data?.roomId,
            participantId: userId == data?.toId ? data?.userId : data?.toId,
            newStatus: "delivered",
            localId: data?.localId,
          });
        }
        // markDeliveredByLocalId(
        //   realm,
        //   String(data?.localId),
        //   String(data?.userId),
        //   true
        // );
      });

      // Reset the flag after setting up events
      setIsSocketInstanceChanged(false);
    }
  }, [isSocketInstanceChanged, userId, realm]);

  // Handle network status changes and socket reconnection
  useEffect(() => {
    const handleNetworkChange = async () => {
      if (
        isConnected &&
        user?._id &&
        NetworkManager.networkManagerInstance.token
      ) {
        Logger.log("Network connected - attempting socket reconnection");

        // Add a small delay to avoid rapid reconnection attempts
        setTimeout(async () => {
          // Check if socket is disconnected or not connected
          const currentSocket = getSocket();
          if (!currentSocket || !currentSocket.connected) {
            Logger.log(
              "Socket disconnected - reinitializing socket connection"
            );
            try {
              currentSocket?.off();
              currentSocket.io.opts.reconnection = false; // stop auto reconnect
              // Disconnect existing socket if any
              disconnectSocket();

              // Reinitialize socket connection
              await _initializeSocket(user._id);

              Logger.log("Socket reconnection successful");
            } catch (error) {
              Logger.log("Socket reconnection failed:", error);
            }
          } else {
            Logger.log("Socket already connected");
          }
        }, 1000); // 1 second delay
      } else if (!isConnected) {
        Logger.log("Network disconnected");
        // Optionally disconnect socket when network is offline to save resources
        // disconnectSocket();
      }
    };

    // Only handle network changes if user is logged in
    if (user?._id && NetworkManager.networkManagerInstance.token) {
      //handleNetworkChange();
    }
  }, [isConnected]);

  useEffect(() => {
    // Check every minute, regardless of foreground/background
    const interval = setInterval(async () => {
      const res = await NetworkManager.networkManagerInstance?.get(
        GET_LOGOUT_SESSION_TIME,
        undefined,
        false
      );
      Logger.log("GET_LOGOUT_SESSION_TIME res", res);
      let adminMinutes = res?.session_time;
      const last = await getData("loginTimeStamp");
      if (!last) return;
      Logger.log("last", last);
      Logger.log("Date.now()", Date.now() / 100);
      const diffMs = Math.floor(Date.now() / 1000) - Number(last);
      const diffMinutes = Math.floor(diffMs / 60);
      Logger.log("diffMinutes", diffMinutes);
      if (diffMinutes >= adminMinutes) {
        await clearSession();
        _logout(); // navigate to login
        console.log("Session expired — user logged out.");
      }
    }, 60 * 1000); // 1-minute checks

    return () => clearInterval(interval);
  }, []);

  const _logout = async () => {
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        LOGOUT,
        undefined,
        true
      );
      Logger.log("logout res", res);
      if (res != undefined) {
        const socket = getSocket();
        if (socket) {
          socket.io.opts.reconnection = false; // stop auto reconnect
        }
        disconnectSocket();
        clearUser();
        setInitialRouteName(RouteNames.login);
        removeData(asyncStorageKey.access_token);
        removeData(asyncStorageKey.refresh_token);
        removeData("userData");
        removeData("loginTimeStamp");
        NetworkManager.networkManagerInstance.token = null;
        reset(RouteNames.auth);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  const _initializeSocket = async (userId) => {
    try {
      // Ensure singleton socket exists
      Logger.log("Initializing socket for userId:", userId);

      const socket = await initSocket(`${SOCKET_URL}?userId=${userId}`);
      //socketRef.current = socket;
      socket.on("connect", async () => {
        Logger.log("Socket connected successfully!", socket.id);
        // Set flag to trigger useEffect in App.js
        setIsSocketInstanceChanged(true);
        const isLocalRoomData = await getData("localRoomData");
        Logger.log("isLocalRoomData", isLocalRoomData);
        if (isLocalRoomData?.roomId) {
          setTimeout(() => {
            const socket = getSocket(); // Get current socket at emit time
            socket?.emit("join_room", isLocalRoomData);
          }, 50);
        }
      });
      // Setup socket events - these will always use the current socket instance
    } catch (e) {
      Logger.log("Global socket init error", e);
    }
  };

  const [displayName, setDisplayName] = useState("");
  const [senderDisplayName, setSenderDisplayName] = useState("");
  const _getContactName = async (phoneNumber) => {
    const contactName = await getContactName(phoneNumber, getData);
    setDisplayName(contactName);
    return contactName;
  };
  const _getSenderContactName = async (phoneNumber) => {
    const contactName = await getContactName(phoneNumber, getData);
    setSenderDisplayName(contactName);
    return contactName;
  };
  const _handleGroupRoom = async (data) => {
    Logger.log("_handleGroupRoom");
    const localUserData = await getData("userData");
    const {
      roomId,
      messageType,
      message,
      actionId,
      localId,
      sender_name,
      sender_phoneNumber,
      userId,
      senderId,
      type,
      send_timeStamp,
      seen_details,
      addedTo_name,
      receiverPhoneNumber,
    } = data;
    try {
      const checkMessageType = [
        "text",
        "image",
        "video",
        "doc",
        "voice",
        "added",
        "left",
        "removed",
      ];

      if (checkMessageType.includes(messageType)) {
        const contactName = await _getContactName(
          receiverPhoneNumber ?? sender_phoneNumber
        );

        const senderContactName = await _getSenderContactName(
          sender_phoneNumber ?? receiverPhoneNumber
        );
        const newMessage = {
          localId: localId ?? "",
          roomId: roomId,
          sender_name:
            senderContactName == "" ? sender_phoneNumber : senderContactName,
          roomName: "",
          senderId: senderId,
          message: message,
          messageType: messageType,

          isDownloaded: messageType == "text" ? true : false,
          sender_phoneNumber: sender_phoneNumber ?? receiverPhoneNumber,
          addedTo_name:
            messageType == "added"
              ? localUserData?._id == actionId
                ? "You"
                : contactName == ""
                ? receiverPhoneNumber
                : contactName
              : contactName == ""
              ? receiverPhoneNumber
              : contactName,
          send_timeStamp: send_timeStamp, // In seconds
          seen_details: [],
        };
        const existing = realm.objectForPrimaryKey("Message", String(localId));
        if (!existing) {
          upsertMessage(realm, newMessage);
        }
        messageType == "added" && _createRoom(data);
        const chatRoom = getChatRoomById(realm, roomId);
        const currentUnread =
          chatRoom?.roomDetails?.message_details?.unRead_count || 0;
        updateChatRoomMessage(realm, roomId, {
          lastMessageTime: send_timeStamp,
          senderId: senderId,
          message: message,
          sender_phoneNumber: sender_phoneNumber ?? receiverPhoneNumber,

          messageType: messageType,
          unRead_count:
            messageType == "added" ||
            messageType == "removed" ||
            messageType == "left"
              ? 0
              : currentUnread + 1,
          senderName:
            senderContactName == "" ? sender_phoneNumber : senderContactName,
          actionName: data?.isGroup
            ? localUserData?._id == actionId
              ? "You"
              : contactName == ""
              ? receiverPhoneNumber ?? sender_name
              : contactName
            : "",
        });
        setIsNotificationReceived(true);
      }

      if (messageType == "removed" && actionId == localUserData?._id) {
        deleteChatRoom(realm, String(data?.roomId));
        setIsNotificationReceived(true);
      }

      if (messageType == "left") {
        Logger.log("group deleting room");
        const chatRoom = getChatRoomById(realm, roomId);
        // const existingRoom = realm.objectForPrimaryKey("ChatRoom", roomId);
        // Logger.log("existingRoom", existingRoom);
        Logger.log("chatRoom", chatRoom);
        const roomDetails = chatRoom?.roomDetails;
        //setIsNotificationReceived(true);
        Logger.log("actionId", actionId);
        Logger.log("roomDetails?.created_by", roomDetails?.created_by);
        if (actionId == roomDetails?.created_by) {
          deleteChatRoom(realm, String(data?.roomId));
          //setIsNotificationReceived(true);
        }
      }
    } catch (e) {
      Logger.log("delete chatroom error", e);
    }
  };

  const _createRoom = (data) => {
    const roomId = data?.roomId;
    const localId = data?.localId;
    const senderId = data?.senderId;
    const sender_name = data?.sender_name;
    const messageType = data?.messageType;
    const encrypted_message = data?.message;
    const receiverId = data?.actionId ?? data?.toId;
    const send_timeStamp = Number(data?.send_timeStamp);
    if (!roomId || !localId) return;
    const existingRoom = realm.objectForPrimaryKey("ChatRoom", roomId);
    if (data?.type == "panic") return;
    if (!existingRoom) {
      const isGroup = data?.isGroup;

      const participants = [
        {
          _id: receiverId,
          isBlocked: false,
          participant_details: {
            _id: senderId,
            name: sender_name,
            countryCode: "+91",
            phoneNumber: isGroup ? "" : data?.sender_phoneNumber,
            onlineStatus: true,
            isDelete: false,
            image: isGroup ? "" : data?.image,
          },
        },
      ];
      const room = createRoomForRecipient(
        realm,
        receiverId, // recipient's user ID
        participants,
        roomId,
        isGroup,
        data?.roomName || "",
        data?.groupImage || "",
        data?.chatkeyId || "",
        data?.send_timeStamp,
        data?.userId,
        ""
      );

      Logger.log("room created:", room?._id);
    }

    // Update chat room last message + unread count
    const chatRoom = getChatRoomById(realm, roomId);
    const currentUnread =
      chatRoom?.roomDetails?.message_details?.unRead_count || 0;
    updateChatRoomMessage(realm, roomId, {
      lastMessageTime: send_timeStamp,
      senderId: senderId,
      sender_phoneNumber: data?.sender_phoneNumber ?? data?.receiverPhoneNumber,
      message: encrypted_message,
      messageType: messageType,
      unRead_count: currentUnread + 1,
      senderName: sender_name || "",
      actionName: data?.isGroup ? data?.addedTo_name : "",
    });

    setIsNotificationReceived(true);
    // Skip only if this is my own message echo AND it's already stored locally
    const existing = realm.objectForPrimaryKey("Message", String(localId));
    if (existing) return;
    Logger.log("hereeeeee");
    saveIncomingMessage(realm, data);
  };

  const missedMessages = async (messages, currentSocket) => {
    const localUserData = await getData("userData");
    messages?.data?.forEach(async (item) => {
      Logger.log("socket missed messages", messages);
      if (item.messageType == "delete_msg") {
        const ids = [];
        ids.push(item.localId);

        deleteMessagesFromRealm(realm, ids);
        return;
      }

      if (item.messageType == "removed" && item?.actionId == user?._id) {
        deleteChatRoom(realm, String(item?.roomId));
      }

      const {
        localId,
        roomId,
        senderId,
        sender_name,
        message,
        messageType,
        send_timeStamp,
        _id,
        isGroup,
        image,
        groupImage,
        sender_phoneNumber,
        roomName,
        chatkeyId,
        seen_details,
        mediaType,
        media_name,
        media_duration,
        addedTo_name,
        isForwarded,
        actionId,
        receiverPhoneNumber,
      } = item;
      const contactName = await _getContactName(
        receiverPhoneNumber ?? sender_phoneNumber
      );
      const senderContactName = await _getSenderContactName(sender_phoneNumber);

      const newMessage = {
        localId: localId,
        roomId: roomId,
        roomName: isGroup ? roomName : localUserData?.name,
        isDownloaded: messageType == "text" ? true : false,
        sender_name: !isGroup
          ? sender_name
          : senderContactName == ""
          ? sender_phoneNumber
          : senderContactName,
        senderId: senderId,
        isForwarded: isForwarded || false,
        message: message,
        messageType: messageType, // text,image,video,voice, doc, sticker
        send_timeStamp: send_timeStamp, // In seconds
        seen_details: [],
        addedTo_name: isGroup
          ? actionId == localUserData?._id
            ? "You"
            : contactName == ""
            ? receiverPhoneNumber
            : contactName
          : "",
        sender_phoneNumber: sender_phoneNumber ?? receiverPhoneNumber,
        mediaType: mediaType ?? "",
        media_name: media_name ?? "",
        media_duration: media_duration ?? "",
      };
      Logger.log("socket missed messages newMessage", !isGroup);
      currentSocket?.emit("ack_global_messages", item);

      const existing = realm.objectForPrimaryKey("Message", String(localId));
      if (existing) return;
      if (!roomId || !localId) return;
      const existingRoom = realm.objectForPrimaryKey("ChatRoom", roomId);
      if (!existingRoom) {
        const participants = [
          {
            _id: _id,
            isBlocked: false,
            participant_details: {
              _id: senderId,
              name: roomName,
              countryCode: "+91",
              phoneNumber: sender_phoneNumber,
              onlineStatus: true,
              isDelete: false,
              image: isGroup ? groupImage : image,
            },
          },
        ];
        if (messageType == "added" && item.actionId == user?._id) {
          const room = await createRoomForRecipient(
            realm,
            user?._id,
            participants,
            roomId,
            isGroup,
            roomName || "",
            groupImage || "",
            chatkeyId || "",
            send_timeStamp,
            senderId
          );
          Logger.log("room created", room);
        } else {
          if (
            messageType == "text" ||
            messageType == "image" ||
            messageType == "video" ||
            messageType == "voice" ||
            messageType == "doc"
          ) {
            const room = await createRoomForRecipient(
              realm,
              user?._id,
              participants,
              roomId,
              isGroup,
              roomName || "",
              groupImage || "",
              chatkeyId || "",
              send_timeStamp,
              senderId
            );
            Logger.log("room created", room);
          }
        }
      }
      Logger.log("missedMessages newMessage", newMessage);
      upsertMessage(realm, newMessage);

      // Update chat room last message + unread count
      const chatRoom = getChatRoomById(realm, roomId);

      const currentUnread =
        chatRoom?.roomDetails?.message_details?.unRead_count || 0;
      updateChatRoomMessage(realm, roomId, {
        lastMessageTime: send_timeStamp,
        senderId: senderId,
        message: message,
        messageType: messageType,
        unRead_count: currentUnread + 1,
        senderName: !isGroup
          ? sender_name
          : senderContactName == ""
          ? sender_phoneNumber
          : senderContactName,
        sender_phoneNumber: sender_phoneNumber ?? receiverPhoneNumber,
        actionName: isGroup
          ? contactName == ""
            ? receiverPhoneNumber
            : contactName
          : "",
      });
    });
    if (messages?.delivery_msgList?.length > 0) {
      messages?.delivery_msgList.forEach((item) => {
        const { localId, roomId, senderId, toId } = item;
        updateMessageStatus({
          realm,
          roomId: roomId,
          participantId: senderId,
          newStatus: "delivered",
          localId: localId,
        });
        // markDeliveredByLocalId(
        //   realm,
        //   String(localId),
        //   String(senderId),
        //   true
        // );
        _updateDeliveredMsgDB();
      });
    }

    if (messages?.seen_msgList?.length > 0) {
      messages?.seen_msgList.forEach((item) => {
        const { localId, senderId, roomId } = item;
        updateMessageStatus({
          realm,
          roomId: roomId,
          participantId: senderId,
          newStatus: "seen",
          localId: localId,
        });
        //markSeenByLocalId(realm, String(localId), String(senderId), true);
        _updateDBSeenMsg(item);
      });
    }
  };

  const _updateDeliveredMsgDB = async () => {
    const res = await NetworkManager?.networkManagerInstance?.get(
      DELIVERED_MSG,
      undefined,
      false
    );
    Logger.log("_updateDBDeliveredMsg ress", res);
  };
  const _updateDBDeliveredMsg = async (data) => {
    const queryParams = {
      localId: data?.localId,
      participantId: data?.userId,
    };
    const res = await NetworkManager.networkManagerInstance.get(
      addQueryParamsToUrl(UPDATE_DB_DELIVERED_MSG, queryParams),
      undefined,
      false
    );
    Logger.log("_updateDBDeliveredMsg ress", res);
  };

  const _updateDBSeenMsg = async (data) => {
    const queryParams = {
      senderId: data?.seenBy,
      roomId: data?.roomId,
    };
    const res = await NetworkManager.networkManagerInstance.get(
      addQueryParamsToUrl(UPDATE_DB_SEEN_MSG, queryParams),
      undefined,
      false
    );
    Logger.log("_updateDBSeenMsg ress", res);
  };

  Utility.sharedInstance.HOC = {
    generateAccessToken: () => {
      generateAccessToken();
    },
    showHideProgressBar: (status) => {
      console.log(status);
      setShowProgressBar(status);
    },
    showPreview: (status, imageUri, fileType) => {
      Logger.log("showPreview", status, imageUri, fileType);
      setPreviewVisible(status);
      setPreviewImage(imageUri);
      setFileType(fileType);
    },
  };

  const getToken = async () => {
    await _retrieveData(
      "text",
      asyncStorageKey.access_token,
      encryptionKey,
      async (access_token) => {
        Logger.log("access_token", access_token);
        if (access_token && access_token != null) {
          const userData = await getData("userData");
          setUser(userData);
          setLoginToken(access_token);
          NetworkManager.networkManagerInstance.token = access_token;
          //_initializeSocket(userData?._id);
          setIsLoading(false);
        } else {
          setIsLoading(false);
        }
      }
    );
  };

  const generateAccessToken = async () => {
    const userData = await getData("userData");
    setUser(userData);
    Logger.log("userData", userData);
    await _retrieveData(
      "text",
      asyncStorageKey.refresh_token,
      encryptionKey,
      async (refresh_token) => {
        Logger.log("refresh_token", refresh_token);
        if (refresh_token && refresh_token != null) {
          _storeData(
            "text",
            asyncStorageKey.access_token,
            refresh_token,
            encryptionKey
          );
          NetworkManager.networkManagerInstance.token = refresh_token;
          try {
            const res = await NetworkManager.networkManagerInstance?.get(
              `${REGENERATE_ACCESS_TOKEN}`,
              undefined,
              false
            );
            Logger.log("regenerate acess token res", res);
            if (res != undefined) {
              _storeData(
                "text",
                asyncStorageKey.access_token,
                res?.accessToken,
                encryptionKey
              );
              NetworkManager.networkManagerInstance.token = res?.accessToken;
              //_initializeSocket(userData?._id);
            } else {
              regenerateAccessToken(userData?._id);
            }
          } catch (err) {
            Logger.log(err);
          }
        } else {
          return null;
        }
      }
    );
  };

  const regenerateAccessToken = async (id) => {
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        `${GENERATE_SESSION_TOKEN}/${id}`,
        undefined,
        false
      );
      Logger.log("re_regenerate acess token res", res);
      if (res != undefined) {
        _storeData(
          "text",
          asyncStorageKey.access_token,
          res?.data?.accessToken,
          encryptionKey
        );
        _storeData(
          "text",
          asyncStorageKey.refresh_token,
          res?.data?.refreshToken,
          encryptionKey
        );
        keys.fcmtoken = res?.data?.deviceToken;
        NetworkManager.networkManagerInstance.token = res?.data?.accessToken;
        const userData = await getData("userData");
        setUser(userData);
        //_initializeSocket(userData?._id);
      } else {
        removeData(asyncStorageKey.access_token);
        removeData(asyncStorageKey.refresh_token);
        NetworkManager.networkManagerInstance.token = null;
        reset(RouteNames.auth);
      }
    } catch (err) {
      Logger.log(err);
    }
  };

  const _saveNotificationMessage = async (message) => {
    Logger.log("_saveNotificationMessage", message);
    const {
      isGroup,
      roomId,
      sender_name,
      roomName,
      sendBy,
      localId,
      encrypted_message,
      image,
      receiverId,
      groupImage,
      messageType,
      receiverPhoneNumber,
      send_timeStamp,
      sender_phoneNumber,
      isForwarded,
      media_name,
      mediaType,
      isDownloaded,
      chatkeyId,
      created_by,
    } = message?.data;
    const contactName = await _getContactName(
      receiverPhoneNumber ?? sender_phoneNumber
    );
    const senderContactName = await _getSenderContactName(sender_phoneNumber);
    const receivedMessage = {
      localId: localId,
      roomId: roomId,
      sender_phoneNumber: sender_phoneNumber ?? "",
      sender_name:
        isGroup == "false"
          ? sender_name
          : senderContactName == ""
          ? sender_phoneNumber
          : senderContactName,
      roomName: roomName,
      senderId: sendBy,
      media_name: media_name,
      mediaType: mediaType,
      isForwarded: isForwarded == "true" ? true : false,
      isDownloaded: isDownloaded == "true" ? true : false,
      message: encrypted_message,
      messageType: messageType,
      send_timeStamp: Number(send_timeStamp),
      seen_details: [],
      addedTo_name: "",
    };
    try {
      // Check if room exists locally, if not create it
      const existingRoom = getChatRoomById(realm, roomId);
      Logger.log("existingRoom", existingRoom, user?._id);
      if (!existingRoom) {
        Logger.log(
          "Room not found locally, creating room for recipient via notification"
        );

        const participants = [
          {
            _id: receiverId,
            isBlocked: false,
            participant_details: {
              _id: receiverId,
              name: sender_name,
              countryCode: "+91",
              phoneNumber: isGroup == "true" ? "" : sender_phoneNumber,
              onlineStatus: true,
              isDelete: false,
              image: isGroup == "true" ? groupImage ?? "" : image,
            },
          },
        ];

        createRoomForRecipient(
          realm,
          receiverId, // recipient's user ID
          participants,
          roomId,
          isGroup == "true",
          roomName || "",
          image || "",
          chatkeyId || "",
          Number(send_timeStamp),
          created_by ?? ""
        );
      }

      // Skip only if this is my own message echo AND it's already stored locally
      const existing = realm.objectForPrimaryKey(
        "Message",
        String(receivedMessage.localId)
      );
      if (!existing) {
        saveIncomingMessage(realm, receivedMessage);
        // Update chat room last message details and unread count
        const chatRoom = getChatRoomById(realm, roomId);
        const currentUnread =
          chatRoom?.roomDetails?.message_details?.unRead_count || 0;
        updateChatRoomMessage(realm, roomId, {
          sender_phoneNumber: sender_phoneNumber ?? receiverPhoneNumber,
          lastMessageTime: Number(send_timeStamp),
          senderId: String(sendBy),
          message: String(encrypted_message),
          messageType: String(messageType),
          unRead_count: currentUnread + 1,
          senderName: String(
            isGroup == "false"
              ? sender_name
              : senderContactName == ""
              ? sender_phoneNumber
              : senderContactName
          ),
          actionName: "",
        });
        updateMessageStatus({
          realm,
          roomId: roomId,
          participantId: receiverId,
          newStatus: "delivered",
          localId: localId,
        });
        //markDeliveredByLocalId(realm, String(localId), String(sendBy), true);
      }

      // Show local notification with sender name as title (only when app is in background)
      if (sender_phoneNumber) {
        // Create message preview based on message type
        const chatKeyId = MasterDecrypt(chatkeyId);
        let messagePreview = decrypt(encrypted_message, chatKeyId);
        if (messageType === "image") {
          messagePreview = "📷 Photo";
        } else if (messageType === "video") {
          messagePreview = "🎥 Video";
        } else if (messageType === "voice") {
          messagePreview = "🎵 Audio";
        } else if (messageType === "doc") {
          messagePreview = "📄 Document";
        }

        await notificationService.showNotificationWithSenderName(
          sender_phoneNumber,
          messagePreview,
          message?.data,
          isGroup === "true",
          roomName
        );
        console.log("showNotificationWithSenderName completed");
      } else {
        console.log("No sender_phoneNumber provided, skipping notification");
      }

      if (isGroup == "true") {
        setIsGroupNotificationReceived(true);
      } else {
        setIsNotificationReceived(true);
      }
    } catch (error) {
      Logger.log("Realm write error:", error);
    }
  };
  const notificationListner = async () => {
    messaging().onNotificationOpenedApp((remoteMessage) => {
      Logger.log(
        "Notification caused app to open from background state:",
        remoteMessage
      );
      if (remoteMessage?.data?.roomId) {
        _saveNotificationMessage(remoteMessage);
      }
      _navigationOnTap(remoteMessage);
    });

    await messaging()
      .getInitialNotification()
      .then((remoteMessage) => {
        Logger.log("remote", remoteMessage);

        if (remoteMessage) {
          if (remoteMessage?.data?.roomId) {
            _saveNotificationMessage(remoteMessage);
          }
          Logger.log(
            "Notification caused app to open from quit state:",
            remoteMessage
          );
          _navigationOnTap(remoteMessage);
        }
      });
    messaging().onMessage(async (message) => {
      Logger.log("message", message);

      if (message?.data?.roomId) {
        _saveNotificationMessage(message);
      }
      // Prevent Firebase notification from showing by not returning anything
      // This suppresses the default notification display
    });
    //setMessagingUnsubscribe(unsubscribe);
    // Background message handler for when app is in background (not killed)
    messaging().setBackgroundMessageHandler(async (remoteMessage) => {
      Logger.log(
        "Background message received (app in background):",
        remoteMessage
      );

      if (remoteMessage?.data?.roomId) {
        try {
          // Save the message to Realm
          await _saveNotificationMessage(remoteMessage);

          Logger.log("Background message processed successfully");
        } catch (error) {
          Logger.log("Error processing background message:", error);
        }
      } else {
        Logger.log("No roomId in message data, skipping processing");
      }

      // Return a promise to indicate the message was processed
      return Promise.resolve();
    });
  };

  return (
    <AudioPlayerProvider>
      <View
        style={{ flex: 1 }}
        onStartShouldSetResponderCapture={() => {
          saveData("loginTimeStamp", (Date.now() / 1000).toString()); // fires for every touch
          return false; // allow child components to still handle the press
        }}
      >
        <NavigationContainer ref={navigationRef}>
          {isLoading ? (
            <View
              style={{
                flex: 1,
                justifyContent: "center",
                backgroundColor: "white",
                alignItems: "center",
              }}
            >
              <Text>{"Loading..."}</Text>
            </View>
          ) : (
            <>
              <Stack.Navigator
                initialRouteName={loginToken ? RouteNames.bottomTab : "auth"}
                screenOptions={{ headerShown: false }}
              >
                <Stack.Screen name={"auth"} component={AuthNavigator} />
                <Stack.Screen
                  name={RouteNames.bottomTab}
                  component={ParentNavigator}
                />
              </Stack.Navigator>
            </>
          )}
        </NavigationContainer>
        <LoaderView animate={showProgressBar} />
        {/* <Preview
          visible={previewVisible}
          imageUri={previewImage}
          type={fileType || ""}
          onClose={() => setPreviewVisible(false)}
          onSend={() => {}}
        /> */}
      </View>
    </AudioPlayerProvider>
  );
};

export default withImagePreview(App);
