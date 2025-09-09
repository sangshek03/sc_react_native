import React, { useState, useEffect, useRef } from "react";
import { View, Text, StatusBar } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import AuthNavigator from "../res/navigation/authNavigator";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import Utility from "./utils/Utility";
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
} from "./utils/storage";
import { asyncStorageKey, encryptionKey } from "./utils/constant";
import {
  _navigationOnTap,
  navigationRef,
  reset,
} from "../res/navigation/rootNavigation";
import { Logger, toBoolean } from "../res/Helper";
import { REGENERATE_ACCESS_TOKEN } from "../res/Network/URL";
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
  markDeliveredByLocalId,
  markSeenByLocalId,
  saveIncomingMessage,
  upsertMessage,
} from "./realm/saveToRealm";
import { realmConfig } from "./realm/realm";
import { Realm } from "realm";
import {
  updateChatRoomMessage,
  getChatRoomById,
  createRoomForRecipient,
} from "./realm/chatRoomUtils";
import { AudioPlayerProvider } from "../res/components/AudioPlayerProvider";
import { getSocket, initSocket } from "./utils/socket";
import { SOCKET_URL } from "../res/Network/URL";

const Stack = createNativeStackNavigator();
import { Socket } from "socket.io-client";

NetworkManager.networkManagerInstance = new NetworkManager();

const App = () => {
  const realm = useRealm();
  const [isLoading, setIsLoading] = useState(true);
  const [showProgressBar, setShowProgressBar] = useState(false);
  const [loginToken, setLoginToken] = useState(null);
  const {
    user,
    setUser,
    setIsOnboardingCompleted,
    setIsNotificationReceived,
    setIsGroupNotificationReceived,
  } = useStore();
  const [previewVisible, setPreviewVisible] = React.useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [fileType, setFileType] = useState(null);
  const socketRef = (useRef < Socket) | (null > null);

  useEffect(() => {
    //Realm.deleteFile(realmConfig);
    //testRealmChat();
    getData("isOnboardingCompleted").then((res) => {
      console.log("isOnboardingCompleted", res);
      setIsOnboardingCompleted(res);
    });
    const init = async () => {};

    init().finally(async () => {
      await BootSplash.hide({ fade: true });
      Utility.sharedInstance._checkPermission();
      console.log("BootSplash has been hidden successfully");
    });

    getToken();
    notificationListner();
    return () => {};
  }, []);

  // Initialize a global socket instance and listeners once user is available
  useEffect(() => {
    if (!user?._id && NetworkManager.networkManagerInstance.token == null)
      return;
    _initializeSocket();

    return () => {};
  }, [user?._id, NetworkManager.networkManagerInstance.token]);

  const _initializeSocket = async () => {
    try {
      // Ensure singleton socket exists
      const socket = initSocket(`${SOCKET_URL}?userId=${user?._id}`);
      socketRef.current = socket;
      socket.on("connect", () => {
        Logger.log("Socket connected!");
      });
      socket.on("connect_error", (err) => {
        Logger.log("Connection error:", err.message);
        //_initializeSocket();
      });
      socket.on("error", (err) => {
        Logger.log("Socket error from server:", err);
      });
      const data = {
        roomId: user?._id,
      };
      socket.emit("join_global_room", data);
      socket.on("user_global_notification", (data) => {
        socket.emit("ack_global_messages", data);
        try {
          Logger.log("user_global_notification", data);

          // Normalize incoming payload
          const isGroup = toBoolean(data?.isGroup);
          const roomId = data?.roomId;
          const localId = data?.localId;
          const senderId = data?.senderId;
          const sender_name = data?.sender_name;
          const messageType = data?.messageType;
          const encrypted_message = data?.message;

          const send_timeStamp = Number(data?.send_timeStamp);

          if (!roomId || !localId) return;
          // Update chat room last message + unread count
          const chatRoom = getChatRoomById(realm, roomId);
          const currentUnread =
            chatRoom?.roomDetails?.message_details?.unRead_count || 0;
          updateChatRoomMessage(realm, roomId, {
            lastMessageTime: send_timeStamp,
            senderId: senderId,
            message: encrypted_message,
            messageType: messageType,
            unRead_count: currentUnread + 1,
            senderName: sender_name || "",
            actionName: "",
          });
          // Skip only if this is my own message echo AND it's already stored locally
          const existing = realm.objectForPrimaryKey(
            "Message",
            String(localId)
          );
          if (existing && String(senderId) === String(user?._id)) return;

          saveIncomingMessage(realm, data);
        } catch (e) {
          Logger.log("user_global_notification error", e);
        }
      });
      socket.on("ack_user_global_receiver", (data) => {
        Logger.log("ack_user_global_receiver", data);
        markDeliveredByLocalId(
          realm,
          String(data?.localId),
          String(data?.userId),
          true
        );
      });
    } catch (e) {
      Logger.log("Global socket init error", e);
    }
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
          setLoginToken(access_token);
          NetworkManager.networkManagerInstance.token = access_token;
          setIsLoading(false);
        } else {
          setIsLoading(false);
        }
      }
    );
  };

  const generateAccessToken = async () => {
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
              _initializeSocket();
            } else {
              removeData(asyncStorageKey.access_token);
              removeData(asyncStorageKey.refresh_token);
              NetworkManager.networkManagerInstance.token = null;
              reset(RouteNames.auth);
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

  const _saveNotificationMessage = (message) => {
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
      messageType,
      send_timeStamp,
      chat_encryptedId,
    } = message?.data;
    const receivedMessage = {
      localId: localId,
      roomId: roomId,
      sender_name: sender_name,
      roomName: roomName,
      senderId: sendBy,
      message: encrypted_message,
      messageType: messageType,
      send_timeStamp: Number(send_timeStamp),
      seen_details: [],
    };
    try {
      // Check if room exists locally, if not create it (WhatsApp-like behavior)
      const existingRoom = getChatRoomById(realm, roomId);
      if (!existingRoom && !toBoolean(isGroup) && user?._id) {
        Logger.log(
          "Room not found locally, creating room for recipient via notification"
        );

        // Create room for recipient with sender's details
        const senderDetails = {
          _id: sendBy,
          name: sender_name || "",
          countryCode: "",
          phoneNumber: "",
          onlineStatus: true,
          isDelete: false,
          image: image,
        };

        createRoomForRecipient(
          realm,
          user._id, // recipient's user ID
          senderDetails,
          roomId,
          chat_encryptedId || ""
        );
      }

      // Skip only if this is my own message echo AND it's already stored locally
      const existing = realm.objectForPrimaryKey(
        "Message",
        String(receivedMessage.localId)
      );
      if (!(existing && String(sendBy) === String(user?._id))) {
        saveIncomingMessage(realm, receivedMessage);
      }
      // markSeenByLocalId(
      //   realm,
      //   receivedMessage.localId,
      //   sendBy,
      //   toBoolean(isGroup)
      // );

      // Update chat room last message details and unread count
      const chatRoom = getChatRoomById(realm, roomId);
      const currentUnread =
        chatRoom?.roomDetails?.message_details?.unRead_count || 0;
      updateChatRoomMessage(realm, roomId, {
        lastMessageTime: Number(send_timeStamp),
        senderId: String(sendBy),
        message: String(encrypted_message),
        messageType: String(messageType),
        unRead_count: currentUnread + 1,
        senderName: String(sender_name || ""),
        actionName: "",
      });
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
      _saveNotificationMessage(remoteMessage);
      _navigationOnTap(remoteMessage);
    });

    await messaging()
      .getInitialNotification()
      .then((remoteMessage) => {
        Logger.log("remote", remoteMessage);

        if (remoteMessage) {
          _saveNotificationMessage(remoteMessage);
          Logger.log(
            "Notification caused app to open from quit state:",
            remoteMessage
          );
          _navigationOnTap(remoteMessage);
        }
      });
    messaging().onMessage(async (message) => {
      Logger.log("message", message);
      _saveNotificationMessage(message);
      if (message?.data?.isGroup == "true") {
        setIsGroupNotificationReceived(true);
      } else {
        setIsNotificationReceived(true);
      }
    });
    //setMessagingUnsubscribe(unsubscribe);
    messaging().setBackgroundMessageHandler(async (remoteMessage) => {
      _saveNotificationMessage(remoteMessage);
      Logger.log("Message handled in the background!===>", remoteMessage);
      _navigationOnTap(remoteMessage);
    });
  };

  return (
    <AudioPlayerProvider>
      <View style={{ flex: 1 }}>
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
