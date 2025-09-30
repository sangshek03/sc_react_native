declare module "react-native-push-notification" {
  interface PushNotificationOptions {
    id?: string | number;
    title?: string;
    message?: string;
    data?: any;
    soundName?: string;
    playSound?: boolean;
    vibrate?: boolean;
    priority?: "high" | "low" | "max" | "min" | "default";
    importance?: "high" | "low" | "max" | "min" | "default";
    smallIcon?: string;
    largeIcon?: string;
    color?: string;
    channelId?: string;
  }

  interface ChannelOptions {
    channelId: string;
    channelName: string;
    channelDescription: string;
    playSound: boolean;
    soundName: string;
    importance: number;
    vibrate: boolean;
  }

  interface PushNotification {
    configure(options: {
      onRegister?: (token: any) => void;
      onNotification?: (notification: any) => void;
      onRegistrationError?: (error: any) => void;
      permissions?: {
        alert: boolean;
        badge: boolean;
        sound: boolean;
      };
      popInitialNotification?: boolean;
      requestPermissions?: boolean;
    }): void;
    localNotification(options: PushNotificationOptions): void;
    createChannel(
      options: ChannelOptions,
      callback: (created: boolean) => void
    ): void;
    channelExists(channelId: string, callback: (exists: boolean) => void): void;
    cancelLocalNotifications(options: { id: string }): void;
    cancelAllLocalNotifications(): void;
    getDeliveredNotifications(callback: (notifications: any[]) => void): void;
    removeAllDeliveredNotifications(): void;
  }

  const PushNotification: PushNotification;
  export default PushNotification;
}
