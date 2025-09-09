import React, { cache } from "react";
import { Image, StyleSheet, TouchableOpacity } from "react-native";
import { AppFastImage, AppImage, AppText, AppView } from "./commonComponents";
import { apptheme } from "../Theme/theme";
import { ASSET_URL } from "../Network/URL";
import { Logger, phoneWidth } from "../Helper";
import { defaultProfileImage } from "../assets/Assets";
import ContactIcon from "../assets/svg/contactpic.svg";
import FastImage from "react-native-fast-image";
import useStore from "../../src/zustand/store";
import Utility from "../../src/utils/Utility";
import { useImagePreview } from "../HOC/withImagePreview";
interface ChatListCardProps {
  name: string;
  lastMessage: string;
  imageUrl: string;
  groupImage?: string;
  time: number;
  unreadCount: number;
  onPress: () => void;
  messageType: string;
  senderId?: string;

  actionName?: string;

  senderName?: string;

  isGroup?: boolean;
  groupName?: string;
}

const ChatListCard: React.FC<ChatListCardProps> = ({
  name,
  lastMessage,
  groupName,
  groupImage,
  imageUrl,
  time,
  unreadCount,
  onPress,
  messageType,
  senderId,
  actionName,
  senderName,
  isGroup,
}) => {
  const message =
    messageType == "text"
      ? lastMessage
      : messageType == "images"
      ? "Photo"
      : messageType == "videos"
      ? "Video"
      : messageType == "documents"
      ? "Document"
      : messageType == "audios"
      ? "Audio"
      : messageType == "left" ||
        messageType == "added" ||
        messageType == "removed"
      ? lastMessage
      : "";
  const { user } = useStore();
  const avatarUrl = imageUrl?.startsWith("/")
    ? ASSET_URL + imageUrl
    : ASSET_URL + `/${imageUrl}`;

  const LeftName = messageType == "left" ? senderName : "";
  const you =
    messageType == "added" || messageType == "removed"
      ? senderId == user?._id
        ? "You"
        : senderName
      : "";
  Logger.log(" senderId == user?._id", senderId);
  const { showImagePreview } = useImagePreview();

  return (
    <TouchableOpacity onPress={onPress} style={styles.container}>
      <AppView style={styles.imageContainer}>
        {imageUrl ? (
          <TouchableOpacity
            onPress={() => {
              showImagePreview(avatarUrl);
            }}
          >
            <AppFastImage
              source={{ uri: avatarUrl, cache: FastImage.cacheControl.web }}
              style={styles.avatar}
            />
          </TouchableOpacity>
        ) : (
          <AppView style={styles.circle}>
            <ContactIcon />
          </AppView>
        )}
      </AppView>
      <AppView style={styles.textContainer}>
        <AppView isRow style={styles.header}>
          <AppText
            style={{
              ...apptheme.h15,

              top: message ? 0 : 12,
            }}
          >
            {isGroup ? groupName : name}
          </AppText>
          {time && (
            <AppText style={styles.time}>
              {new Date(time * 1000).toLocaleString(undefined, {
                hour: "2-digit",
                minute: "2-digit",
                hour12: false,
              })}
            </AppText>
          )}
        </AppView>

        <AppView isRow style={styles.messageContainer}>
          <AppText style={styles.lastMessage} numberOfLines={1}>
            {you
              ? you + " " + messageType + " " + actionName
              : LeftName
              ? LeftName + " " + message
              : isGroup
              ? senderId == user?._id
                ? `${message}`
                : senderName
                ? `${senderName} : ${message}`
                : ""
              : message}
          </AppText>
          {unreadCount > 0 && (
            <AppView style={styles.unreadBadge}>
              <AppText style={styles.unreadText}>{unreadCount}</AppText>
            </AppView>
          )}
        </AppView>
      </AppView>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    //paddingHorizontal: 16,
    paddingVertical: 10,
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#E8E6F1",
    width: phoneWidth - 30,
    alignSelf: "center",
  },
  imageContainer: {
    marginRight: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 100,
  },
  textContainer: {
    flex: 1,
    justifyContent: "center",
  },
  header: {
    justifyContent: "space-between",
    marginBottom: 2,
  },
  name: {
    fontSize: 16,
    fontWeight: "bold",
  },
  time: {
    fontSize: 12,
    color: "#888",
  },
  messageContainer: {
    justifyContent: "space-between",
    alignItems: "center",
  },
  lastMessage: {
    fontSize: 14,
    color: "#555",
    flex: 1, // take available space
  },
  unreadBadge: {
    backgroundColor: "#25D366", // WhatsApp green
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    paddingHorizontal: 5,
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 10,
  },
  unreadText: {
    color: "white",
    fontSize: 12,
    fontWeight: "bold",
  },
  circle: {
    width: 46,
    height: 46,
    borderRadius: 100,
    //marginRight: 10,
    backgroundColor: "#FFE9DE",
    alignItems: "center",
    justifyContent: "center",
  },
});

export default ChatListCard;
