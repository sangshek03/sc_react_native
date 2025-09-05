import React, { useState, useEffect } from "react";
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
  markSeenByLocalId,
  saveIncomingMessage,
  upsertMessage,
} from "./realm/saveToRealm";
import { realmConfig } from "./realm/realm";
import { Realm } from "realm";
import { updateChatRoomMessage, getChatRoomById } from "./realm/chatRoomUtils";
const Stack = createNativeStackNavigator();
NetworkManager.networkManagerInstance = new NetworkManager();

const App = () => {
  const realm = useRealm();
  const [isLoading, setIsLoading] = useState(true);
  const [showProgressBar, setShowProgressBar] = useState(false);
  const [loginToken, setLoginToken] = useState(null);
  const {
    setIsOnboardingCompleted,
    setIsNotificationReceived,
    setIsGroupNotificationReceived,
  } = useStore();
  const [previewVisible, setPreviewVisible] = React.useState(false);
  const [previewImage, setPreviewImage] = useState(null);
  const [fileType, setFileType] = useState(null);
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
      encrypted_message,
      receiverId,
      messageType,
      send_timeStamp,
    } = message?.data;
    const receivedMessage = {
      localId: "1756999316876-63734",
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
      saveIncomingMessage(realm, receivedMessage);
      markSeenByLocalId(
        realm,
        receivedMessage.localId,
        sendBy,
        toBoolean(isGroup)
      );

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
  );
};

export default withImagePreview(App);
