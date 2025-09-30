/**
 * @format
 */
import "react-native-gesture-handler";
import { AppRegistry } from "react-native";
import App from "./App";
import { name as appName } from "./app.json";
import Root from "./app/src/Root";
import "./app/res/Languages/i18n";
import messaging from "@react-native-firebase/messaging";
import NotificationService from "./app/res/services/NotificationService";
import { MasterDecrypt } from "./app/src/utils/Utility";
import { decrypt } from "./app/src/utils/Utility";

// Register background handler for killed state
messaging().setBackgroundMessageHandler(async (remoteMessage) => {
  console.log("Background message handler called:", remoteMessage);
  // Show local notification with sender name as title (only when app is in background)
  if (remoteMessage?.data?.sender_phoneNumber) {
    // Create message preview based on message type
    const chatKeyId = MasterDecrypt(remoteMessage?.data?.chatkeyId);
    let messagePreview = decrypt(
      remoteMessage?.data?.encrypted_message,
      chatKeyId
    );
    if (remoteMessage?.data?.messageType === "image") {
      messagePreview = "📷 Photo";
    } else if (remoteMessage?.data?.messageType === "video") {
      messagePreview = "🎥 Video";
    } else if (remoteMessage?.data?.messageType === "voice") {
      messagePreview = "🎵 Audio";
    } else if (remoteMessage?.data?.messageType === "doc") {
      messagePreview = "📄 Document";
    }

    await NotificationService.getInstance().showNotificationWithSenderName(
      remoteMessage?.data?.sender_phoneNumber,
      messagePreview,
      remoteMessage?.data,
      remoteMessage?.data?.isGroup === "true",
      remoteMessage?.data?.roomName
    );
    console.log("showNotificationWithSenderName completed");
  } else {
    console.log("No sender_phoneNumber provided, skipping notification");
  }
});

AppRegistry.registerComponent(appName, () => Root);
