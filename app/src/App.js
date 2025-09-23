import React, { useState, useEffect, useRef } from "react";
import { View, Text, StatusBar, Alert, TouchableOpacity } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import AuthNavigator from "../res/navigation/authNavigator";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Utility, {
  addQueryParamsToUrl,
  decrypt,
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
  } = useStore();
  const [previewVisible, setPreviewVisible] = React.useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [fileType, setFileType] = useState(null);
  const socketRef = (useRef < Socket) | (null > null);
  const { isForeground } = useAppVisibility();
  const isConnected = useNetworkStatus();
  const socket = getSocket();
  const userId = user?._id;
  useEffect(() => {
    Logger.log(
      "decrypt test message",
      decrypt(
        "d42facf960f8a5532041bf32dea5aa28:c076603e09b43b38e9d1f8af54d4db60749bb23b4927238a4a353a543f11cf573658998cb566176f19164d76b1e65c4acafdbb4c89669bf409e8e50b9998a71517a701cfedc67c73898ffa970e223e27c1364df3cd61df42c416a24c4a155c95",
        "SIREN_chat_roomMFQFDZ9J511758261"
      )
    );
    // Only delete Realm file in development or when needed
    // Commenting out to preserve chat rooms between app launches
    //Realm.deleteFile(realmConfig);
    //testRealmChat();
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
    return () => {};
  }, []);

  useEffect(() => {
    if (NetworkManager.networkManagerInstance.token) {
      const HEARTBEAT_INTERVAL = 20000; // 20 sec
      const sendHeartbeat = () => {
        Logger.log("userId", userId);
        Logger.log("sendHeartbeat");
        if (socket.connect) {
          socket.emit("heartbeat", { userId });
        }
      };
      // send immediately + schedule
      sendHeartbeat();
      const intervalId = setInterval(sendHeartbeat, HEARTBEAT_INTERVAL);
      return () => clearInterval(intervalId);
    }
  }, [NetworkManager.networkManagerInstance.token]);

  // useEffect(() => {
  //   if(isForeground){
  //     const userData = getData("userData");
  //     _initializeSocket(userData?._id);
  //   }

  // }, [isForeground]);

  // // Handle network status changes and socket reconnection
  // useEffect(() => {
  //   const handleNetworkChange = async () => {
  //     if (
  //       isConnected &&
  //       user?._id &&
  //       NetworkManager.networkManagerInstance.token
  //     ) {
  //       Logger.log("Network connected - attempting socket reconnection");

  //       // Add a small delay to avoid rapid reconnection attempts
  //       setTimeout(async () => {
  //         // Check if socket is disconnected or not connected
  //         const currentSocket = getSocket();
  //         if (!currentSocket || !currentSocket.connected) {
  //           Logger.log(
  //             "Socket disconnected - reinitializing socket connection"
  //           );
  //           try {
  //             // Disconnect existing socket if any
  //             disconnectSocket();

  //             // Reinitialize socket connection
  //             await _initializeSocket(user._id);

  //             Logger.log("Socket reconnection successful");
  //           } catch (error) {
  //             Logger.log("Socket reconnection failed:", error);
  //           }
  //         } else {
  //           Logger.log("Socket already connected");
  //         }
  //       }, 1000); // 1 second delay
  //     } else if (!isConnected) {
  //       Logger.log("Network disconnected");
  //       // Optionally disconnect socket when network is offline to save resources
  //       // disconnectSocket();
  //     }
  //   };

  //   // Only handle network changes if user is logged in
  //   if (user?._id && NetworkManager.networkManagerInstance.token) {
  //     handleNetworkChange();
  //   }
  // }, [isConnected, user?._id, NetworkManager.networkManagerInstance.token]);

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

      const socket = initSocket(`${SOCKET_URL}?userId=${userId}`);
      socketRef.current = socket;

      socket.on("connect", async () => {
        Logger.log("Socket connected successfully!");
        const isLocalRoomData = await getData("localRoomData");
        Logger.log("isLocalRoomData", isLocalRoomData);
        if (isLocalRoomData) {
          socketRef.current?.emit("join_room", isLocalRoomData);
        }
      });

      socket.on("reconnect", (attemptNumber) => {
        Logger.log("Socket reconnected after", attemptNumber, "attempts");
      });

      socket.on("reconnect_failed", () => {
        Logger.log("Socket reconnection failed - will retry on network change");
      });

      socket.on("connect_error", (err) => {
        Logger.log("Socket connection error:", err.message);
      });

      socket.on("disconnect", (reason) => {
        Logger.log("Socket disconnected. Reason:", reason);
        if (
          reason === "io server disconnect" ||
          reason === "io client disconnect"
        ) {
          // Server disconnected or client disconnected - don't auto reconnect
          Logger.log("Socket disconnected by server or client");
        }
      });

      socket.on("error", (err) => {
        Logger.log("Socket error from server:", err);
      });
      socket.on("missedMessages", (data) => {
        Logger.log("missedMessages", data);
        missedMessages(data);
      });
      const data = {
        roomId: userId,
      };
      //socket.emit("join_global_room", data);
      socket.on("user_global_notification_for_seen_msg", (data) => {
        try {
          updateMessageStatus({
            realm,
            roomId: data?.roomId,
            participantId: data?.toId,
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

      socket.on("user_global_notification", async (data, ackData) => {
        if (ackData) ackData({ status: "ok" });
        if (data?.type == "profile_update") {
          updateParticipantDetails(realm, data?._id, data?.details?.userId, {
            image: data?.details?.image,
          });
        }
        Logger.log("user_global_notification", data, ackData);
        const skipTypes = ["online", "offline", "profile_update"];
        const existingRoom = realm.objectForPrimaryKey(
          "ChatRoom",
          data?.roomId
        );
        Logger.log("existingRoom", existingRoom);
        if (
          existingRoom &&
          data?.messageType == "online" &&
          data?.messageType == "offline"
        ) {
          const roomDetails = existingRoom?.roomDetails;
          const participants = (roomDetails?.participant_list || []).map(
            (item) => ({
              _id: item?.participant_details?._id,
              isBlocked: item?.isBlocked,
              participant_details: {
                _id: item?.participant_details?._id,
                name:
                  roomDetails?.participant_list?.[0]?.participant_details
                    ?.name ?? "",
                countryCode: item?.participant_details?.countryCode,
                phoneNumber: item?.participant_details?.phoneNumber,
                onlineStatus: data?.messageType == "online" ? true : false,
                isDelete: false,
                image: item?.participant_details?.image || "",
              },
            })
          );
          try {
            realm.write(() => {
              roomDetails.isGroup;
              roomDetails.groupName;
              roomDetails.image;
              roomDetails.chat_encryptedId;
              roomDetails.participant_list = participants;
              const md = roomDetails?.message_details || {};
              if (md) {
                roomDetails.message_details = {
                  lastMessageTime: Number(
                    roomDetails.message_details?.lastMessageTime ?? 0
                  ),
                  senderId: String(roomDetails.message_details?.senderId ?? ""),
                  message: String(roomDetails.message_details?.message ?? ""),
                  messageType: String(
                    roomDetails.message_details?.messageType ?? "text"
                  ),
                  unRead_count: Number(
                    roomDetails.message_details?.unRead_count ?? 0
                  ),
                  senderName: String(
                    roomDetails.message_details?.senderName ?? ""
                  ),
                  actionName: String(
                    roomDetails.message_details?.actionName ?? ""
                  ),
                };

                existingRoom.lastMessageTime = Number(
                  roomDetails.message_details.lastMessageTime || 0
                );
              }
            });
          } catch (e) {
            Logger.log("update existing room error", e);
          }
        }

        socket.emit("ack_global_messages", data);
        try {
          if (data?.isGroup) {
            if (data?.messageType == "delete_msg") {
              const ids = [data?.localId];
              const messageId = [data?.message];
              deleteMessagesFromRealm(realm, ids);
              updateChatRoomAfterMessageDelete(realm, data?.roomId, messageId);
            } else {
              if (skipTypes.includes(data?.messageType)) return;

              _handleGroupRoom(data);
            }
          } else {
            if (data?.messageType == "delete_msg") {
              const ids = [data?.localId];
              const messageId = [data?.message];
              deleteMessagesFromRealm(realm, ids);
              updateChatRoomAfterMessageDelete(realm, data?.roomId, messageId);
            }
            if (data?.messageType == "left" && data?.leftBy_name == "admin") {
              Logger.log("delete chatroom by admin", data?.roomId);
              deleteChatRoom(realm, data?.roomId);
              setIsNotificationReceived(true);
            } else if (skipTypes.includes(data?.messageType)) return;

            _createRoom(data);
          }
        } catch (e) {
          Logger.log("user_global_notification error", e);
        }
      });

      socket.on("ack_user_global_receiver", (data) => {
        Logger.log("ack_user_global_receiver", data);

        if (data?.isGroup) {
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
              sender_phoneNumber: data?.sender_phoneNumber,
              messageType: messageType,
              unRead_count: currentUnread + 1,
              senderName: sender_name || "",
              actionName: addedTo_name,
            });
          }
        }

        data?.messageType == "delete_msg" ? null : _updateDBDeliveredMsg(data);
        updateMessageStatus({
          realm,
          roomId: data?.roomId,
          participantId: data?.userId,
          newStatus: "delivered",
          localId: data?.localId,
        });
        // markDeliveredByLocalId(
        //   realm,
        //   String(data?.localId),
        //   String(data?.userId),
        //   true
        // );
      });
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
        "document",
        "audio",
        "added",
        "left",
        "removed",
      ];

      if (checkMessageType.includes(messageType)) {
        const contactName = await _getContactName(receiverPhoneNumber);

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
          sender_phoneNumber: "",
          addedTo_name:
            localUserData?._id == actionId
              ? "You"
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
          sender_phoneNumber: "",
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
        const existingRoom = realm.objectForPrimaryKey("ChatRoom", roomId);
        const roomDetails = existingRoom.roomDetails;
        setIsNotificationReceived(true);
        Logger.log("actionId", actionId);
        Logger.log("roomDetails?.created_by", roomDetails?.created_by);
        if (actionId == roomDetails?.created_by) {
          deleteChatRoom(realm, String(data?.roomId));
          setIsNotificationReceived(true);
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
      // const room = await createRoom({
      //   realm,
      //   receiverId,
      //   roomId: roomId,
      //   chat_encryptedId: "",
      //   isGroup,
      //   groupName: isGroup ? data?.groupName || "" : undefined,
      //   groupImage: isGroup ? data?.image || "" : undefined,
      //   participants,
      // });

      Logger.log("room created:", room?._id);
    }

    // Update chat room last message + unread count
    const chatRoom = getChatRoomById(realm, roomId);
    const currentUnread =
      chatRoom?.roomDetails?.message_details?.unRead_count || 0;
    updateChatRoomMessage(realm, roomId, {
      lastMessageTime: send_timeStamp,
      senderId: senderId,
      sender_phoneNumber: data?.isGroup ? "" : data?.sender_phoneNumber,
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

  const missedMessages = async (messages) => {
    messages?.data?.forEach(async (item) => {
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
        receiverPhoneNumber,
      } = item;
      const contactName = await _getContactName(receiverPhoneNumber);
      const senderContactName = await _getSenderContactName(sender_phoneNumber);
      const newMessage = {
        localId: localId,
        roomId: roomId,
        roomName: localUserData?.name,
        sender_name: isGroup
          ? sender_name
          : senderContactName == ""
          ? sender_phoneNumber
          : senderContactName,
        senderId: senderId,
        message: message,
        messageType: messageType, // text,image,video,voice, doc, sticker
        send_timeStamp: send_timeStamp, // In seconds
        seen_details: [],
        addedTo_name: isGroup
          ? contactName == ""
            ? receiverPhoneNumber
            : contactName
          : "",
        sender_phoneNumber: sender_phoneNumber,
        mediaType: mediaType,
        media_name: media_name,
        media_duration: media_duration ?? "",
      };
      const socket = getSocket();
      Logger.log("socketttt", socket);
      socket?.emit("ack_global_messages", item);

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
        sender_phoneNumber: sender_phoneNumber,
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
          _initializeSocket(userData?._id);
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
              _initializeSocket(userData?._id);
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
        _initializeSocket(userData?._id);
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
    //socket.emit("ack_global_messages", message?.data);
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
          sender_phoneNumber: isGroup == "true" ? "" : sender_phoneNumber,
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
    });
    //setMessagingUnsubscribe(unsubscribe);
    messaging().setBackgroundMessageHandler(async (remoteMessage) => {
      if (remoteMessage?.data?.roomId) {
        _saveNotificationMessage(remoteMessage);
      }
      Logger.log("Message handled in the background!===>", remoteMessage);
      //_navigationOnTap(remoteMessage);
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
