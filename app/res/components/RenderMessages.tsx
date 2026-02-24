import React, { useContext, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  StyleSheet,
  Text,
  TouchableOpacity,
} from "react-native";
import {
  AppView,
  AppText,
  AppFastImage,
  AppIcon,
  AppIconTouchable,
} from "./commonComponents";
import { apptheme } from "../Theme/theme";
import Utility, {
  decrypt,
  decryptChatMessage,
  encrypt,
  MasterDecrypt,
} from "../../src/utils/Utility";
import { useRealm } from "@realm/react";
import { markMessageDownloaded } from "../../src/realm/saveToRealm";
import { clockIcon, downlaodIcon, notSendingIcon } from "../assets/Assets";
import SingleTick from "../assets/svg/singletick.svg";
import DoubleTick from "../assets/svg/doubletick.svg";
import { ThemeContext } from "../Theme/ThemeContext";
import useStore from "../../src/zustand/store";
import { ASSET_URL } from "../Network/URL";
import {
  compareDeviceWithServerTime,
  getContactName,
  isAndroid,
  Logger,
} from "../Helper";
import moment from "moment";
import useNetworkStatus from "../hooks/useNetworkStatus";
import VideoPlayer from "../../src/screens/VideoPlayer";
import PlayIcon from "../assets/svg/playicon.svg";
import Delivered from "../assets/svg/delivered.svg";
import DocumentMessage from "./DocumentMessage";
import AudioMessage from "./AudioMessage";
import Clipboard from "@react-native-clipboard/clipboard";
import { getData } from "../../src/utils/storage";
import { useFocusEffect } from "@react-navigation/native";
import Contacts from "react-native-contacts";

interface Message {
  senderId: string;
  message: string;
  messageType: string;
  send_timeStamp: number;
  senderDetails?: any;
  actionDetails?: any;
  read_status?: string;
  readStatus?: boolean;
  uploadStatus?: string;
  addedTo_name?: string;
  sender_name?: string;
  seen_details?: any;
  media_name?: string;
  localId?: string;
  sender_phoneNumber?: string;
  isDownloaded?: boolean;
  isForwarded?: boolean;
  media_duration?: string;
  selectedIds?: string[];
}

// interface RenderMessagesProps {
//   item: Message;
// }
interface RenderMessagesProps {
  item: { type: "date"; _id: string } | { type: "message"; message: Message };
  chatKey?: string;
  isConnected?: boolean;
  isGroup?: boolean;
  onPressMedia?: (url: string, fileType: string) => void;
  serverTime: number;
  onLongPress?: () => void;
  displayName?: string;
  selectedIds?: string[];
}

export const formatChatDate = (dateStr: string): string => {
  const inputDate = moment(dateStr).startOf("day");
  const today = moment().startOf("day");
  const yesterday = moment().subtract(1, "day").startOf("day");

  if (inputDate.isSame(today)) return "Today";
  if (inputDate.isSame(yesterday)) return "Yesterday";

  return inputDate.format("DD MMM YYYY"); // e.g., 05 Aug 2025
};
const RenderMessages: React.FC<RenderMessagesProps> = ({
  item,
  chatKey,
  isConnected,
  isGroup,
  onPressMedia,
  serverTime,
  onLongPress,
  displayName,
  selectedIds,
}) => {
  const theme = useContext(ThemeContext);
  const realm = useRealm();
  const { user, hasContactsPermission } = useStore();
  const [downloadedMessages, setDownloadedMessages] = useState<Set<string>>(
    new Set(),
  );
  const [videoStates, setVideoStates] = useState<{
    [key: string]: {
      fullscreen: boolean;
      showControls: boolean;
      paused?: boolean;
    };
  }>({});
  const copyToClipboard = (message: string) => {
    Clipboard.setString(message);
    // Utility.sharedInstance.showToast('Message Copied!')
  };
  const [currentPlayingId, setCurrentPlayingId] = useState<string | null>(null);
  const [positions, setPositions] = useState<{ [id: string]: number }>({});
  // Heuristic for single-line short text to replicate WhatsApp's compact bubble
  // (defined after chatMessage is computed below)

  if (item.type === "date") {
    // 🔹 Render date separator
    return (
      <AppView style={{ alignItems: "center", marginVertical: 10 }}>
        <AppText style={{ ...apptheme.h14, color: theme.color89 }}>
          {formatChatDate(item._id)}
        </AppText>
      </AppView>
    );
  }
  if (item.type === "message" && item.message.messageType == "removed") {
    const removedByName = item?.message?.sender_name
      ? item?.message?.sender_name
      : item?.message?.senderDetails?.[0]?.name;

    const removedName = item?.message?.addedTo_name
      ? item?.message?.addedTo_name
      : item?.message?.actionDetails?.[0]?.name;
    const senderId =
      item?.message?.senderId ?? item?.message?.senderDetails?.[0]?._id;

    return senderId == user?._id ? (
      <AppView style={{ alignItems: "center", marginVertical: 5 }}>
        <AppText style={{ ...apptheme.h14, color: theme.color89 }}>
          {"You" + " removed " + removedName}
        </AppText>
      </AppView>
    ) : (
      <AppView style={{ alignItems: "center", marginVertical: 5 }}>
        <AppText style={{ ...apptheme.h14, color: theme.color89 }}>
          {removedByName + " removed " + removedName}
        </AppText>
      </AppView>
    );
  }

  if (item.type === "message" && item.message.messageType == "added") {
    const message = item.message;
    const senderId = message?.senderId ?? message?.senderDetails?.[0]?._id;
    const addedByName =
      senderId == user?._id
        ? "You"
        : item?.message?.sender_name
        ? item?.message?.sender_name
        : item?.message?.senderDetails?.[0]?.name;

    const addedToName = item?.message?.addedTo_name
      ? item?.message?.addedTo_name
      : item?.message?.actionDetails?.[0]?.name;
    return senderId == user?._id ? (
      <AppView style={{ alignItems: "center", marginVertical: 5 }}>
        <AppText style={{ ...apptheme.h14, color: theme.color89 }}>
          {"You" + " added " + addedToName}
        </AppText>
      </AppView>
    ) : (
      <AppView style={{ alignItems: "center", marginVertical: 5 }}>
        <AppText style={{ ...apptheme.h14, color: theme.color89 }}>
          {addedByName + " added " + addedToName}
        </AppText>
      </AppView>
    );
  }
  if (item.type === "message" && item.message.messageType == "left") {
    const leftName = item?.message?.sender_name
      ? item?.message?.sender_name
      : item?.message?.actionDetails?.[0]?.name;
    return (
      <AppView style={{ alignItems: "center", marginVertical: 5 }}>
        <AppText style={{ ...apptheme.h14, color: theme.color89 }}>
          {leftName + " left the group"}
        </AppText>
      </AppView>
    );
  }

  const message = item.message;
  const senderId = message?.senderId ?? message?.senderDetails?.[0]?._id;
  const senderPhone = message?.sender_phoneNumber;
  const fileType =
    message.messageType === "text"
      ? "text"
      : message.messageType === "image"
      ? "image"
      : message.messageType === "video"
      ? "video"
      : message.messageType === "voice"
      ? "voice"
      : "document";

  const chatMessage =
    message?.messageType == "left" ||
    message?.messageType == "added" ||
    message?.messageType == "removed"
      ? ""
      : message
      ? decrypt(message?.message ?? item.message, chatKey)
      : "";
  Logger.log(chatMessage);
  const mediaPath = message?.isDownloaded
    ? `file://${chatMessage}`
    : `${ASSET_URL}${chatMessage}`;
  const audioPath = message?.isDownloaded
    ? `file://${chatMessage}`
    : `${ASSET_URL}${chatMessage}`;

  // Keep right padding minimal for long texts; rely on minWidth for short texts
  const textRightPadding = 12;
  const textMinWidth = senderId == user?._id ? 84 : 64; // ensure room for time (+ticks for sent)

  // Heuristic for single-line short text to replicate WhatsApp's compact bubble
  const isLikelySingleLine =
    typeof chatMessage === "string" &&
    chatMessage.indexOf("\n") === -1 &&
    chatMessage.length <= 12;

  const getAdjustedTime = (messageTime: number): Date => {
    messageTime = messageTime * 1000; // normalize to ms
    // If serverTime is not available or invalid, return null to indicate we should wait

    const deviceTime = Date.now();

    const diff = deviceTime - serverTime * 1000;

    let adjusted: number;
    if (diff > 0) {
      // ⏩ device is ahead → add the difference
      adjusted = messageTime + diff;
    } else {
      // ⏪ device is behind → subtract the difference
      adjusted = messageTime - diff; // diff is already negative
    }

    return new Date(adjusted);
  };

  const formatVideoDuration = (milliseconds: number): string => {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  const white13Style = {
    ...apptheme.h13,
    color: theme.primaryBlack,
  };

  const white13600Style = {
    ...apptheme.h13_600,
    color: theme.white,
  };

  const renderTimeAndStatus = () => {
    return (
      <AppView
        isRow
        style={{
          position: "absolute",
          right: 10,
          bottom: 5,
          marginTop: 5,
          alignSelf: "flex-end",
        }}
      >
        <AppText style={fileType == "text" ? white13Style : white13600Style}>
          {getAdjustedTime(message.send_timeStamp).toLocaleString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          })}
        </AppText>

        {message.uploadStatus === "not_sending" ? (
          <TouchableOpacity
            onPress={() => {
              Utility.sharedInstance.showToast(
                "This file is larger than our 25 MB limit and can’t be sent. Try reducing its size.",
              );
            }}
          >
            <AppIcon
              source={notSendingIcon}
              iconstyle={{ width: 14, height: 14, marginLeft: 5 }}
            />
          </TouchableOpacity>
        ) : senderId === user?._id ? (
          (() => {
            // WhatsApp-like states: clock ▶ single ▶ double grey ▶ double blue
            const seenDetails = message?.seen_details || [];

            // pending or uploading → clock icon
            if (
              message.uploadStatus === "uploading" ||
              seenDetails.some((s: any) => s.status === "pending")
            ) {
              return (
                <AppIcon
                  source={clockIcon}
                  iconstyle={{ marginLeft: 5, width: 14, height: 14 }}
                />
              );
            }

            if (seenDetails.length === 0) {
              return <SingleTick />;
            }

            const statuses = seenDetails.map((s: any) => s.status);

            if (statuses.every((s: any) => s === "seen")) {
              // all seen → blue double tick
              return <DoubleTick />;
            } else if (statuses.some((s: any) => s === "seen")) {
              // some seen → delivered state UI (grey double)
              return <Delivered />;
            } else if (statuses.some((s: any) => s === "delivered")) {
              // all delivered (none seen) → grey double
              return <Delivered />;
            } else {
              return <SingleTick />;
            }
          })()
        ) : null}
      </AppView>
    );
  };

  const renderBottomMetaRow = () => {
    return (
      <AppView
        isRow
        style={{
          marginTop: 6,
          alignSelf: "flex-end",
          paddingTop: fileType == "voice" ? 0 : 10,
          paddingRight: 6,
          alignItems: "center",
        }}
      >
        <AppText
          style={{
            ...apptheme.h13,
            color: theme.color89,
          }}
        >
          {getAdjustedTime(message.send_timeStamp).toLocaleString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          })}
        </AppText>
        {message.uploadStatus === "not_sending" ? (
          <TouchableOpacity
            onPress={() => {
              Utility.sharedInstance.showToast(
                "This file is larger than our 25 MB limit and can’t be sent. Try reducing its size.",
              );
            }}
          >
            <AppIcon
              source={notSendingIcon}
              iconstyle={{ width: 14, height: 14, marginLeft: 5 }}
            />
          </TouchableOpacity>
        ) : senderId === user?._id ? (
          (() => {
            const seenDetails = message?.seen_details || [];
            if (
              message.uploadStatus === "uploading" ||
              seenDetails.some((s: any) => s.status === "pending")
            ) {
              return (
                <AppIcon
                  source={clockIcon}
                  iconstyle={{ marginLeft: 5, width: 14, height: 14 }}
                />
              );
            }
            if (seenDetails.length === 0) {
              return <SingleTick />;
            }
            const statuses = seenDetails.map((s: any) => s.status);
            if (statuses.every((s: any) => s === "seen")) {
              return <DoubleTick />;
            } else if (statuses.some((s: any) => s === "seen")) {
              return <Delivered />;
            } else if (statuses.some((s: any) => s === "delivered")) {
              return <Delivered />;
            } else {
              return <SingleTick />;
            }
          })()
        ) : null}
      </AppView>
    );
  };

  const renderInlineTimeAndStatus = () => {
    return (
      <AppView
        isRow
        style={{
          marginLeft: 6,
          alignItems: "center",
        }}
      >
        <AppText
          style={{
            ...apptheme.h13,
            color: theme.color89,
          }}
        >
          {getAdjustedTime(message.send_timeStamp).toLocaleString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          })}
        </AppText>
        {message.uploadStatus === "not_sending" ? (
          <TouchableOpacity
            onPress={() => {
              Utility.sharedInstance.showToast(
                "This file is larger than our 25 MB limit and can’t be sent. Try reducing its size.",
              );
            }}
          >
            <AppIcon
              source={notSendingIcon}
              iconstyle={{ width: 14, height: 14, marginLeft: 5 }}
            />
          </TouchableOpacity>
        ) : senderId === user?._id ? (
          (() => {
            const seenDetails = message?.seen_details || [];
            if (
              message.uploadStatus === "uploading" ||
              seenDetails.some((s: any) => s.status === "pending")
            ) {
              return (
                <AppIcon
                  source={clockIcon}
                  iconstyle={{ marginLeft: 5, width: 14, height: 14 }}
                />
              );
            }
            if (seenDetails.length === 0) {
              return <SingleTick />;
            }
            const statuses = seenDetails.map((s: any) => s.status);
            if (statuses.every((s: any) => s === "seen")) {
              return <DoubleTick />;
            } else if (statuses.some((s: any) => s === "seen")) {
              return <Delivered />;
            } else if (statuses.some((s: any) => s === "delivered")) {
              return <Delivered />;
            } else {
              return <SingleTick />;
            }
          })()
        ) : null}
      </AppView>
    );
  };

  const renderTail = () => {
    const isSent = senderId == user?._id;
    if (isSent) {
      return (
        <AppView
          style={{
            position: "absolute",
            bottom: 0,
            right: -2,
            width: 0,
            height: 0,
            borderTopWidth: 10,
            borderTopColor: "transparent",
            borderLeftWidth: 10,
            borderLeftColor: "#E9DFFF",
            borderRightWidth: 0,
            borderBottomWidth: 0,
          }}
        />
      );
    }
    return (
      <>
        {/* border underlay to match received bubble border */}
        <AppView
          style={{
            position: "absolute",
            bottom: 0,
            left: -3,
            width: 0,
            height: 0,
            borderTopWidth: 10,
            borderTopColor: "transparent",
            borderRightWidth: 10,
            borderRightColor: "#E9E4F3",
            borderLeftWidth: 0,
            borderBottomWidth: 0,
          }}
        />
        <AppView
          style={{
            position: "absolute",
            bottom: 1,
            left: -2,
            width: 0,
            height: 0,
            borderTopWidth: 9,
            borderTopColor: "transparent",
            borderRightWidth: 9,
            borderRightColor: "#FFFFFF",
            borderLeftWidth: 0,
            borderBottomWidth: 0,
          }}
        />
      </>
    );
  };

  const handleOpenLink = (chatMessage: string) => {
    try {
      let url = chatMessage.toString().trim();

      // If no scheme, add https://
      if (!/^https?:\/\//i.test(url)) {
        url = "https://" + url;
      }

      Linking.openURL(url);
    } catch (error) {
      console.log("Error opening link:", error);
    }
  };

  const handleDialPhone = (raw: string) => {
    try {
      const digitsOnly = raw.replace(/[^+\d]/g, "");
      if (!digitsOnly) {
        return;
      }
      Linking.openURL(`tel:${digitsOnly}`);
    } catch (error) {
      console.log("Error opening dialer:", error);
    }
  };

  const handleOpenEmail = (email: string) => {
    try {
      const addr = email.trim();
      if (!addr) {
        return;
      }
      Linking.openURL(`mailto:${addr}`);
    } catch (error) {
      console.log("Error opening email:", error);
    }
  };

  const renderLinkifiedText = (
    text: string,
    baseStyle: any,
  ): React.ReactNode => {
    const parts = text.split(
      /(https?:\/\/[\w.-]+(?:\/[\w\-._~:?#\[\]@!$&'()*+,;=%]*)?|www\.[\w.-]+(?:\/[\w\-._~:?#\[\]@!$&'()*+,;=%]*)?|\+?\d[\d\s\-()]{6,}\d|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/gi,
    );
    return (
      <AppText style={{ ...baseStyle }}>
        {parts.map((part, index) => {
          const isUrl = /^(https?:\/\/|www\.)/i.test(part);
          const isPhone = !isUrl && /^\+?\d[\d\s\-()]{6,}\d$/.test(part.trim());
          const isEmail =
            !isUrl &&
            !isPhone &&
            /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(part.trim());
          if (isUrl) {
            return (
              <Text
                key={`url-${index}`}
                onPress={() => handleOpenLink(part)}
                style={{ textDecorationLine: "underline", color: "blue" }}
              >
                {part}
              </Text>
            );
          }
          if (isPhone) {
            return (
              <Text
                key={`phone-${index}`}
                onPress={() => handleDialPhone(part)}
                style={{ textDecorationLine: "underline", color: "blue" }}
              >
                {part}
              </Text>
            );
          }
          if (isEmail) {
            return (
              <Text
                key={`email-${index}`}
                onPress={() => handleOpenEmail(part)}
                style={{ textDecorationLine: "underline", color: "blue" }}
              >
                {part}
              </Text>
            );
          }
          return <Text key={`text-${index}`}>{part}</Text>;
        })}
      </AppText>
    );
  };

  return (
    <AppView style={{ flex: 1 }}>
      {message.isForwarded ? (
        <AppText
          style={{
            ...apptheme.h12_400,
            ...(senderId == user?._id
              ? { alignSelf: "flex-end" }
              : { alignSelf: "flex-start" }),
          }}
        >
          {"Forwarded"}
        </AppText>
      ) : null}
      {fileType === "image" ? (
        <AppView
          style={{
            ...styles.messageMediaContainer,
            ...(senderId == user?._id
              ? styles.sentMessage
              : styles.receivedMessage),
          }}
        >
          {senderId != user?._id && isGroup && (
            <AppText
              style={{
                ...apptheme.h14_600,
                ...(senderId == user?._id
                  ? { alignSelf: "flex-end" }
                  : { alignSelf: "flex-start" }),
              }}
            >
              {senderId != user?._id && (displayName ?? senderPhone)}
            </AppText>
          )}
          <TouchableOpacity
            disabled={selectedIds?.length != 0}
            onLongPress={message.isDownloaded ? onLongPress : () => {}}
            onPress={() => onPressMedia!(mediaPath.toString(), fileType)}
            style={{
              ...styles.mediaContainer,
              alignSelf: senderId == user?._id ? "flex-end" : "flex-start",
            }}
          >
            <AppFastImage
              source={
                message.uploadStatus === "uploading"
                  ? { uri: chatMessage }
                  : {
                      uri: mediaPath,
                    }
              }
              style={styles.image}
            />
            {message.uploadStatus === "uploading" && (
              <AppView
                style={{
                  position: "absolute",
                  right: 0,
                  bottom: 0,
                  top: 0,
                  left: 0,
                  alignSelf: "center",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ActivityIndicator size="large" color={theme.themeColor} />
              </AppView>
            )}

            {renderTimeAndStatus()}

            {senderId != user?._id &&
              !message?.isDownloaded &&
              !downloadedMessages.has(message.localId || "") && (
                <AppIconTouchable
                  style={{
                    position: "absolute",
                    right: 0,
                    bottom: 0,
                    top: 0,
                    left: 0,
                    zIndex: 1,
                    alignSelf: "center",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                  onPress={async () => {
                    try {
                      const localPath = await Utility.sharedInstance.download(
                        message,
                        chatMessage,
                      );
                      if (localPath == undefined) {
                        return;
                      }
                      Logger.log("localPath", localPath);
                      // Encrypt local path with same chatKey and persist
                      const encryptedLocal = encrypt(
                        localPath,
                        String(chatKey),
                      );
                      markMessageDownloaded(
                        realm as any,
                        String(message.localId || ""),
                        encryptedLocal,
                      );
                      // Update local state to hide download icon immediately
                      setDownloadedMessages((prev) =>
                        new Set(prev).add(message.localId || ""),
                      );
                      Logger.log("encryptedLocal", encryptedLocal);
                    } catch (e) {
                      Logger.log("download error", e);
                    }
                  }}
                  source={downlaodIcon}
                  iconstyle={{
                    tintColor: theme.themeColor,
                    ...styles.downloadIcon,
                  }}
                />
              )}
          </TouchableOpacity>
        </AppView>
      ) : fileType === "video" ? (
        <AppView
          style={{
            //paddingRight: 8,
            //paddingBottom: 8,
            ...styles.messageMediaContainer,
            ...(senderId == user?._id
              ? styles.sentMessage
              : styles.receivedMessage),
          }}
        >
          {senderId != user?._id && isGroup && (
            <AppText
              style={{
                ...(senderId == user?._id
                  ? { alignSelf: "flex-end" }
                  : { alignSelf: "flex-start" }),
              }}
            >
              {senderId != user?._id && (displayName ?? senderPhone)}
            </AppText>
          )}
          <TouchableOpacity
            disabled={selectedIds?.length != 0}
            style={{
              ...styles.mediaContainer,
              alignSelf: senderId == user?._id ? "flex-end" : "flex-start",
            }}
            onLongPress={message.isDownloaded ? onLongPress : () => {}}
          >
            {message.uploadStatus === "uploading" && (
              <AppView
                style={{
                  position: "absolute",
                  right: 0,
                  bottom: 0,
                  top: 0,
                  left: 0,
                  alignSelf: "center",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ActivityIndicator size="large" color={theme.themeColor} />
              </AppView>
            )}

            {senderId != user?._id &&
            !message?.isDownloaded &&
            !downloadedMessages.has(message.localId || "") ? (
              <AppIconTouchable
                style={{
                  position: "absolute",
                  right: 0,
                  bottom: 0,
                  top: 0,
                  left: 0,
                  zIndex: 1,

                  alignSelf: "center",
                  alignItems: "center",
                  justifyContent: "center",
                }}
                onLongPress={message.isDownloaded ? onLongPress : () => {}}
                onPress={async () => {
                  try {
                    const localPath = await Utility.sharedInstance.download(
                      message,
                      chatMessage,
                    );
                    if (localPath == undefined) {
                      return;
                    }
                    Logger.log("localPath", localPath);
                    // Encrypt local path with same chatKey and persist
                    const encryptedLocal = encrypt(localPath, String(chatKey));
                    markMessageDownloaded(
                      realm as any,
                      String(message.localId || ""),
                      encryptedLocal,
                    );
                    // Update local state to hide download icon immediately
                    setDownloadedMessages((prev) =>
                      new Set(prev).add(message.localId || ""),
                    );
                    Logger.log("encryptedLocal", encryptedLocal);
                  } catch (e) {
                    Logger.log("download error", e);
                  }
                }}
                source={downlaodIcon}
                iconstyle={{
                  tintColor: theme.themeColor,
                  ...styles.downloadIcon,
                }}
              />
            ) : (
              <TouchableOpacity
                disabled={selectedIds?.length != 0}
                onLongPress={message.isDownloaded ? onLongPress : () => {}}
                onPress={() => {
                  Logger.log("mmm", mediaPath);
                  const messageId = message.localId || "";
                  setVideoStates((prev) => ({
                    ...prev,
                    [messageId]: {
                      fullscreen: true,
                      showControls: true,
                      paused: false,
                    },
                  }));
                }}
                style={{
                  position: "absolute",
                  top: 0,
                  right: 0,
                  bottom: 0,
                  zIndex: 1,
                  left: 0,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <PlayIcon />
              </TouchableOpacity>
            )}
            <VideoPlayer
              background={
                message?.uploadStatus === "uploading" ? chatMessage : mediaPath
              }
              onFullscreenPlayerDidDismiss={() => {
                const messageId = message.localId || "";
                setVideoStates((prev) => ({
                  ...prev,
                  [messageId]: {
                    fullscreen: false,
                    showControls: false,
                    paused: true,
                  },
                }));
              }}
              fullscreen={
                videoStates[message.localId || ""]?.fullscreen || false
              }
              paused={videoStates[message.localId || ""]?.paused !== false}
              controls={
                videoStates[message.localId || ""]?.showControls || false
              }
            />
            {renderTimeAndStatus()}
            {/* Video Duration Overlay */}
            {message.media_duration && (
              <AppView style={styles.videoDurationOverlay}>
                <AppText style={styles.videoDurationText}>
                  {formatVideoDuration(parseInt(message.media_duration))}
                </AppText>
              </AppView>
            )}
          </TouchableOpacity>

          {/* {renderBottomMetaRow()} */}
        </AppView>
      ) : fileType === "document" ? (
        <AppView
          style={{
            ...styles.messageMediaContainer,
            paddingRight: 8,
            paddingBottom: 8,

            ...(senderId == user?._id
              ? styles.sentMessage
              : styles.receivedMessage),
          }}
        >
          {senderId != user?._id && isGroup && (
            <AppText
              style={{
                ...(senderId == user?._id
                  ? { alignSelf: "flex-end" }
                  : { alignSelf: "flex-start" }),
              }}
            >
              {senderId != user?._id && (displayName ?? senderPhone)}
            </AppText>
          )}
          <AppView
            style={{
              ...styles.documentmediaContainer,
              alignSelf: senderId == user?._id ? "flex-end" : "flex-start",
            }}
          >
            {senderId != user?._id &&
              !message?.isDownloaded &&
              !downloadedMessages.has(message.localId || "") && (
                <AppIconTouchable
                  style={{
                    position: "absolute",
                    right: 0,
                    bottom: 0,
                    top: 0,
                    left: 0,
                    zIndex: 1,

                    alignSelf: "center",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                  onPress={async () => {
                    try {
                      const localPath = await Utility.sharedInstance.download(
                        message,
                        chatMessage,
                      );
                      Logger.log("localPath", localPath);
                      if (localPath == undefined) {
                        return;
                      }
                      // Encrypt local path with same chatKey and persist
                      const encryptedLocal = encrypt(
                        localPath,
                        String(chatKey),
                      );
                      markMessageDownloaded(
                        realm as any,
                        String(message.localId || ""),
                        encryptedLocal,
                      );
                      // Update local state to hide download icon immediately
                      setDownloadedMessages((prev) =>
                        new Set(prev).add(message.localId || ""),
                      );
                      Logger.log("encryptedLocal", encryptedLocal);
                    } catch (e) {
                      Logger.log("download error", e);
                    }
                  }}
                  source={downlaodIcon}
                  iconstyle={{
                    tintColor: theme.themeColor,
                    ...styles.downloadIcon,
                  }}
                />
              )}
            <DocumentMessage
              disabled={selectedIds?.length != 0}
              onLongPress={message.isDownloaded ? onLongPress : () => {}}
              uri={mediaPath.toString()}
              name={message.media_name}
            />
            {message.uploadStatus === "uploading" && (
              <AppView
                style={{
                  position: "absolute",
                  right: 0,
                  bottom: 0,
                  top: 0,
                  left: 0,
                  alignSelf: "center",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ActivityIndicator size="large" color={theme.themeColor} />
              </AppView>
            )}
          </AppView>

          {renderBottomMetaRow()}
        </AppView>
      ) : fileType === "voice" ? (
        <AppView
          style={{
            ...styles.messageMediaContainer,
            paddingRight: 8,
            paddingBottom: 3,
            ...(senderId == user?._id
              ? styles.sentMessage
              : styles.receivedMessage),
          }}
        >
          {senderId != user?._id && isGroup && (
            <AppText
              style={{
                ...(senderId == user?._id
                  ? { alignSelf: "flex-end" }
                  : { alignSelf: "flex-start" }),
              }}
            >
              {senderId != user?._id && (displayName ?? senderPhone)}
            </AppText>
          )}
          <AppView
            isRow
            style={{
              ...styles.audioContainer,
              alignSelf: senderId == user?._id ? "flex-end" : "flex-start",
            }}
          >
            <AudioMessage
              onLongPress={message.isDownloaded ? onLongPress : () => {}}
              isDownloaded={message?.isDownloaded}
              onDownload={async () => {
                try {
                  const localPath = await Utility.sharedInstance.download(
                    message,
                    chatMessage,
                  );
                  if (localPath == undefined) {
                    return;
                  }
                  Logger.log("localPath", localPath);
                  // Encrypt local path with same chatKey and persist
                  const encryptedLocal = encrypt(localPath, String(chatKey));
                  markMessageDownloaded(
                    realm as any,
                    String(message.localId || ""),
                    encryptedLocal,
                  );
                  // Update local state to hide download icon immediately
                  setDownloadedMessages((prev) =>
                    new Set(prev).add(message.localId || ""),
                  );
                  Logger.log("encryptedLocal", encryptedLocal);
                } catch (e) {
                  Logger.log("download error", e);
                }
              }}
              path={audioPath}
              messageId={message.localId}
              storedDuration={message.media_duration}
            />

            {/* time & ticks rendered on outer bubble below content */}
          </AppView>
          {renderBottomMetaRow()}
        </AppView>
      ) : fileType === "text" ? (
        <>
          {senderId != user?._id && isGroup && (
            <AppText
              style={{
                ...(senderId == user?._id
                  ? { alignSelf: "flex-end" }
                  : { alignSelf: "flex-start" }),
              }}
            >
              {senderId != user?._id && (displayName || senderPhone)}
            </AppText>
          )}

          {chatMessage && (
            <AppView
              //isRow
              style={{
                //flexWrap: "wrap",
                //minWidth: "30%",
                ...styles.messageContainer,
                paddingRight: isLikelySingleLine ? 8 : textRightPadding,
                paddingBottom: isLikelySingleLine ? 6 : 20,
                minWidth: isLikelySingleLine ? undefined : textMinWidth,
                ...(senderId == user?._id
                  ? styles.sentMessage
                  : styles.receivedMessage),
              }}
            >
              {/* <TouchableOpacity onLongPress={()=>{copyToClipboard(chatMessage.toString())}}> */}
              {isLikelySingleLine ? (
                <AppView
                  isRow
                  style={{ alignItems: "flex-end", flexShrink: 1 }}
                >
                  {renderLinkifiedText(chatMessage.toString(), {
                    ...apptheme.h15,
                    padding: 4,
                    flexShrink: 1,
                    top: isAndroid ? 2 : 0,
                    color: theme.primaryBlack,
                  })}
                  {renderInlineTimeAndStatus()}
                </AppView>
              ) : (
                <>
                  {renderLinkifiedText(chatMessage.toString(), {
                    ...apptheme.h15,
                    padding: 4,
                    flexShrink: 1,
                    top: isAndroid ? 2 : 0,
                    color: theme.primaryBlack,
                  })}

                  {chatMessage && renderTimeAndStatus()}
                </>
              )}
              {/* </TouchableOpacity> */}
            </AppView>
          )}
        </>
      ) : null}
    </AppView>
  );
};

const styles = StyleSheet.create({
  messageContainer: {
    maxWidth: "80%",

    padding: 5,
    borderRadius: 20,
    position: "relative",
    //alignItems: "center",
    //justifyContent: "center",
  },
  mediaContainer: {
    //width: 200,
    //height: 200,
    maxWidth: "70%", // take up to ~70 % of the chat screen width
    maxHeight: 300,
    //borderWidth: 1,

    //borderColor: "#E9E4F3",
    //borderRadius: 1,
    //alignItems: "center",
    //justifyContent: "center",
  },
  messageMediaContainer: {
    //maxWidth: "80%",
    padding: 8,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    //width: 200,
    //height: 300,
    overflow: "hidden",
    width: "100%", // fill the container’s width
    aspectRatio: 1,
    borderRadius: 10,
  },
  documentmediaContainer: {
    //width: 174,
    maxWidth: "80%",
    height: 136,
    //borderWidth: 1,
    //borderColor: "#E9E4F3",
  },
  audioContainer: {
    width: 224,
    height: 50,
    //borderWidth: 1,
    //borderRadius: 6,
    //borderColor: "#E9E4F3",
    alignItems: "center",
  },

  sentMessage: {
    alignSelf: "flex-end",
    backgroundColor: "#E9DFFF",
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 0,
  },
  receivedMessage: {
    backgroundColor: "#FFFFFF",
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "#E9E4F3",
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 0,
    shadowColor: "#00000008",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  downloadIcon: {
    width: 30,
    height: 30,

    //marginTop: 8,
    //margin: 10,
  },
  videoDurationOverlay: {
    position: "absolute",
    bottom: 5,
    left: 8,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  videoDurationText: {
    color: "white",
    fontSize: 11,
    fontWeight: "600",
  },
});

export default RenderMessages;
