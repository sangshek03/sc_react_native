import PushNotification from "react-native-push-notification";
import { Platform } from "react-native";
import { getAppState, getContactName, Logger } from "../Helper";
import { getData } from "../../src/utils/storage";
import { MasterDecrypt } from "../../src/utils/Utility";
import { _navigationOnTap } from "../navigation/rootNavigation";
import notifee from "@notifee/react-native";

class NotificationService {
  private static instance: NotificationService;
  private isInitialized = false;

  private constructor() {}

  public static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  public initialize() {
    if (this.isInitialized) {
      console.log("NotificationService already initialized");
      return;
    }

    console.log("Initializing NotificationService...");

    // Create notification channel for Android
    if (Platform.OS === "android") {
      console.log("Creating notification channel for Android");

      // Check if channel already exists
      PushNotification.channelExists("hiastro-notifications", (exists) => {
        console.log("Channel 'hiastro-notifications' exists:", exists);
        if (!exists) {
          console.log("Creating new notification channel...");
          PushNotification.createChannel(
            {
              channelId: "hiastro-notifications",
              channelName: "HiAstro Notifications",
              channelDescription: "Notifications for HiAstro chat messages",
              playSound: true,
              soundName: "default",
              importance: 4,
              vibrate: true,
            },
            (created) => {
              console.log(`New notification channel created: ${created}`);
              if (created) {
                console.log("Channel created successfully");
              } else {
                console.log("Failed to create channel");
              }
            }
          );
        } else {
          console.log("Channel already exists, reusing existing channel");
          // Even if channel exists, let's try to reconfigure it
          PushNotification.createChannel(
            {
              channelId: "hiastro-notifications",
              channelName: "HiAstro Notifications",
              channelDescription: "Notifications for HiAstro chat messages",
              playSound: true,
              soundName: "default",
              importance: 4,
              vibrate: true,
            },
            (created) => {
              console.log(`Channel reconfigured: ${created}`);
            }
          );
        }
      });
    }

    console.log("Configuring PushNotification...");

    PushNotification.configure({
      // (optional) Called when Token is generated (iOS and Android)
      onRegister: function (token) {
        console.log("PushNotification TOKEN:", token);
      },

      // (required) Called when a remote or local notification is opened or received
      onNotification: function (notification) {
        console.log("PushNotification onNotification:", notification);
        // Handle notification tap
        if (notification.userInteraction) {
          // Handle notification tap action
          _navigationOnTap(notification);
          console.log("PushNotification tapped:", notification);
        }
      },

      // (optional) Called when the user fails to register for remote notifications.
      onRegistrationError: function (err) {
        console.error("PushNotification registration error:", err.message, err);
      },

      // IOS ONLY (optional): default: all - Permissions to register.
      permissions: {
        alert: true,
        badge: true,
        sound: true,
      },

      // Should the initial notification be popped automatically
      popInitialNotification: true,

      // (optional) default: true
      requestPermissions: Platform.OS === "ios",
    });

    this.isInitialized = true;
    console.log("NotificationService initialized successfully");
  }

  public async showLocalNotification(
    title: string,
    message: string,
    data?: any,
    options?: {
      soundName?: string;
      playSound?: boolean;
      vibrate?: boolean;
      priority?: "high" | "low" | "max" | "min" | "default";
      importance?: "high" | "low" | "max" | "min" | "default";
    }
  ) {
    const notificationId = Date.now();
    console.log("Generated notification ID:", notificationId);
    const appState = getAppState();

    if (appState !== "active") {
      console.log("App is background/killed — skipping local notification");
      return;
    }
    try {
      // First try: Basic notification with default settings
      try {
        const basicConfig = {
          message: message,
          title: `You have a new message from ${title}`, // Basic title
          userInfo: data,
        };

        console.log("Trying basic notification:", basicConfig);
        PushNotification.localNotification(basicConfig);
        console.log("Basic notification sent successfully");
      } catch (error) {
        console.log("Basic notification failed:", error);
      }

      //   // Second try: Enhanced notification with minimal Android config
      //   setTimeout(() => {
      //     try {
      //       const enhancedConfig = {
      //         id: notificationId,
      //         title: title,
      //         message: message,
      //         data: data,
      //         smallIcon: "ic_launcher",
      //         largeIcon: "ic_launcher",
      //         color: "#FF6B6B",
      //         channelId: "hiastro-notifications",
      //       };

      //       console.log("Trying enhanced notification:", enhancedConfig);
      //       PushNotification.localNotification(enhancedConfig);
      //       console.log("Enhanced notification sent successfully");
      //     } catch (error) {
      //       console.log("Enhanced notification failed:", error);
      //     }
      //   }, 500);
    } catch (error) {
      console.error("Error calling PushNotification.localNotification:", error);
    }

    return notificationId;
  }

  public async showNotificationWithSenderName(
    senderPhoneNumber: string,
    message: string,
    data?: any,
    isGroup: boolean = false,
    groupName?: string
  ) {
    console.log("showNotificationWithSenderName called with:", {
      senderPhoneNumber,
      message,
      isGroup,
      groupName,
    });

    try {
      // TEMPORARY: Skip contact lookup completely for debugging
      let senderName = ""; // Use phone number directly
      const contactName = await getContactName(senderPhoneNumber, getData);
      senderName = contactName;
      // Create appropriate title based on group or individual chat
      let title: string;
      if (isGroup && groupName) {
        title = `${senderName} in ${groupName}`;
      } else {
        title = senderName;
      }

      console.log("Final notification title:", title);
      // // Create a channel (required for Android)
      // const channelId = await notifee.createChannel({
      //   id: "default",
      //   name: "hiastro-notifications",
      // });
      // await notifee.displayNotification({
      //   title: `You have a new message from ${title}`,
      //   body: message,
      //   android: {
      //     channelId,
      //     smallIcon: "ic_launcher", // optional, defaults to 'ic_launcher'.
      //     // pressAction is needed if you want the notification to open the app when pressed
      //     pressAction: {
      //       id: "default",
      //     },
      //   },
      // });
      // Show local notification with custom title
      return await this.showLocalNotification(title, message, data);
    } catch (error) {
      console.error("Error showing notification with sender name:", error);
      // Fallback to phone number if contact name lookup fails
      const fallbackTitle =
        isGroup && groupName
          ? `${senderPhoneNumber} in ${groupName}`
          : senderPhoneNumber;
      console.log("Using fallback title:", fallbackTitle);
      return await this.showLocalNotification(fallbackTitle, message, data);
    }
  }

  public cancelNotification(notificationId: string | number) {
    PushNotification.cancelLocalNotifications({
      id: notificationId.toString(),
    });
  }

  public cancelAllNotifications() {
    PushNotification.cancelAllLocalNotifications();
  }

  public getDeliveredNotifications(callback: (notifications: any[]) => void) {
    PushNotification.getDeliveredNotifications(callback);
  }

  public removeAllDeliveredNotifications() {
    PushNotification.removeAllDeliveredNotifications();
  }

  // Test method to verify notification system works
  public async testNotification() {
    console.log("Testing notification system...");
    const notificationId = await this.showLocalNotification(
      "Test Notification",
      "This is a test notification to verify the system works",
      { test: true }
    );
    console.log("Test notification sent with ID:", notificationId);
    return notificationId;
  }
}

export default NotificationService;
