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
import notifee from "@notifee/react-native";

AppRegistry.registerComponent(appName, () => Root);
// Register headless task
// AppRegistry.registerHeadlessTask("BackgroundFCMTask", () => async (data) => {
//   console.log("Headless FCM data:", data);
//   // Create a channel (required for Android)
//   // const channelId = await notifee.createChannel({
//   //   id: "default",
//   //   name: "hiastro-notifications",
//   // });

//   // // Display a notification
//   // await notifee.displayNotification({
//   //   title: "Notification Title",
//   //   body: "Main body content of the notification",
//   //   android: {
//   //     channelId,
//   //     smallIcon: "ic_notification", // optional, defaults to 'ic_launcher'.
//   //     // pressAction is needed if you want the notification to open the app when pressed
//   //     pressAction: {
//   //       id: "default",
//   //     },
//   //   },
//   // });
//   // Show local notification with sender name as title (only when app is in background)
//   if (data?.data?.sender_phoneNumber) {
//     // Create message preview based on message type
//     const chatKeyId = MasterDecrypt(data?.data?.chatkeyId);
//     let messagePreview = decrypt(data?.data?.encrypted_message, chatKeyId);
//     if (data?.data?.messageType === "image") {
//       messagePreview = "📷 Photo";
//     } else if (data?.data?.messageType === "video") {
//       messagePreview = "🎥 Video";
//     } else if (data?.data?.messageType === "voice") {
//       messagePreview = "🎵 Audio";
//     } else if (data?.data?.messageType === "doc") {
//       messagePreview = "📄 Document";
//     }

//     await NotificationService.getInstance().showNotificationWithSenderName(
//       data?.data?.sender_phoneNumber,
//       messagePreview,
//       data?.data,
//       data?.data?.isGroup === "true",
//       data?.data?.roomName
//     );
//     console.log("showNotificationWithSenderName completed");
//   } else {
//     console.log("No sender_phoneNumber provided, skipping notification");
//   }
// });
