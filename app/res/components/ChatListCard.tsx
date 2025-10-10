import React, { cache, useEffect, useRef, useState } from "react";
import { Alert, Image, StyleSheet, TouchableOpacity } from "react-native";
import { AppFastImage, AppImage, AppText, AppView } from "./commonComponents";
import { apptheme } from "../Theme/theme";
import { ASSET_URL } from "../Network/URL";
import { isIOS, Logger, phoneWidth } from "../Helper";
import { defaultProfileImage } from "../assets/Assets";
import ContactIcon from "../assets/svg/contactpic.svg";
import FastImage from "react-native-fast-image";
import useStore from "../../src/zustand/store";
import Utility, { requestContactsPermission } from "../../src/utils/Utility";
import { useImagePreview } from "../HOC/withImagePreview";
import Contacts from "react-native-contacts";
import { useFocusEffect } from "@react-navigation/native";
import People from "../assets/svg/people.svg";
import { updateParticipantDetails } from "../../src/realm/chatRoomUtils";
import { useRealm } from "@realm/react";
interface ChatListCardProps {
  name: any;
  lastMessage: string;
  imageUrl: string;
  groupImage?: string;
  time: number;
  unreadCount: number;
  onPress: () => void;
  messageType: string;
  senderId?: string;
  senderPhone?: string;
  actionName?: string;
  senderName?: string;
  contactNames?: Record<string, string>;
  isGroup?: boolean;
  groupName?: string;
  isForwarded?: boolean;
  serverTime?: number | null;
  roomId?: string;
  participantId?: string;
  userId?: string;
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
  isForwarded = false,
  senderPhone,
  serverTime,
  roomId,
  participantId,
  userId,
}) => {
  const message =
    messageType == "text"
      ? lastMessage
      : messageType == "image"
      ? "Photo"
      : messageType == "video"
      ? "Video"
      : messageType == "doc"
      ? "Document"
      : messageType == "voice"
      ? "Audio"
      : messageType == "left" ||
        messageType == "added" ||
        messageType == "removed"
      ? lastMessage
      : "";
  const { user, searchValue, hasContactsPermission, setHasContactsPermission } =
    useStore();
  const [displayName, setDisplayName] = useState(
    senderPhone?.replace("+91", "") ?? ""
  );
  const realm = useRealm();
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
  const { showImagePreview } = useImagePreview();
  const [contactNames, setContactNames] = useState<Record<string, string>>({});
  const nameCache = useRef<Record<string, string>>({});

  useFocusEffect(
    React.useCallback(() => {
      Logger.log("senderPhone=>>>>>>", senderPhone);
      senderPhone && hasContactsPermission && _getContactName(senderPhone);
    }, [senderPhone, searchValue, hasContactsPermission])
  );

  const _getContactName = async (phoneNumber: string) => {
    const key = phoneNumber?.replace("+91", "");
    Logger.log("keyy", key);
    //if (nameCache.current[key]) return nameCache.current[key];
    try {
      const results = await Contacts.getContactsByPhoneNumber(key);
      Logger.log("results", results);
      const found = isIOS
        ? results?.[0]?.givenName
          ? results?.[0]?.givenName
          : key
        : results?.[0]?.displayName ?? key;
      nameCache.current[key] = found;
      updateParticipantDetails(realm, roomId!, participantId!, {
        name: found,
      });
      setDisplayName(nameCache.current[key]);
    } catch (error) {
      console.error("Error fetching contact name:", error);
    }

    //setContactNames((prev) => ({ ...prev, [key]: found }));
    Logger.log("found", nameCache.current);
    //return found;
  };

  const getAdjustedTime = (messageTime: number): Date | null => {
    messageTime = messageTime * 1000; // normalize to ms

    // If serverTime is not available or invalid, return null to indicate we should wait
    if (!serverTime || isNaN(Number(serverTime))) {
      return null;
    }

    const deviceTime = Date.now();

    const diff = deviceTime - Number(serverTime) * 1000;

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

  const formatTime = (messageTime: number): string => {
    const messageDate = getAdjustedTime(messageTime);

    // If serverTime is not loaded yet, return empty string
    if (!messageDate) {
      return "";
    }

    const now = new Date();

    // Reset time to start of day for accurate day comparison
    const messageDay = new Date(
      messageDate.getFullYear(),
      messageDate.getMonth(),
      messageDate.getDate()
    );
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    // Check if it's today
    if (messageDay.getTime() === today.getTime()) {
      return messageDate.toLocaleString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
    }

    // Check if it's yesterday
    if (messageDay.getTime() === yesterday.getTime()) {
      return "Yesterday";
    }

    // Check if it's within the past week (last 7 days)
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);

    if (messageDay.getTime() >= weekAgo.getTime()) {
      // Return day name (Monday, Tuesday, etc.)
      return messageDate.toLocaleDateString(undefined, { weekday: "long" });
    }

    // For messages older than a week, show date
    return messageDate.toLocaleDateString(undefined, {
      month: "2-digit",
      day: "2-digit",
      year: "2-digit",
    });
  };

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
            {isGroup ? <People width={30} height={30} /> : <ContactIcon />}
          </AppView>
        )}
      </AppView>
      <AppView style={styles.textContainer}>
        <AppView isRow style={{ ...styles.header }}>
          <AppText
            numberOfLines={1}
            style={{
              ...apptheme.h15,
              maxWidth: phoneWidth - 150,
              //top: message ? 0 : 12,
            }}
          >
            {isGroup
              ? groupName
              : displayName ?? senderPhone?.replace("+91", "")}
          </AppText>
          {time == 0 ? null : (
            <AppText style={styles.time}>{formatTime(time)}</AppText>
          )}
        </AppView>

        <AppView isRow style={styles.messageContainer}>
          {isForwarded ? null : (
            <AppText style={styles.lastMessage} numberOfLines={1}>
              {you
                ? you + " " + messageType + " " + actionName
                : LeftName
                ? LeftName +
                  " " +
                  (message == "Left the room" ? "left the group" : message)
                : isGroup
                ? senderId == user?._id
                  ? `You: ${message}`
                  : senderName
                  ? `${displayName ?? senderPhone}: ${message}`
                  : ""
                : message}
            </AppText>
          )}
          {isForwarded
            ? null
            : unreadCount > 0 && (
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
