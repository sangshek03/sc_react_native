import React, { useEffect, useState } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
  ScrollView,
  Text,
} from "react-native";
import ChatListCard from "../../../res/components/ChatListCard";
import { AppList, AppView } from "../../../res/components/commonComponents";
import { RouteNames } from "../../../res/navigation/routenames";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import NetworkManager from "../../../res/Network/NetworkManager";
import {
  CONTACTLIST,
  CREATE_ROOM,
  ROOMLIST,
  UN_DELIVERED_MESAGES,
  USERDETAILS,
} from "../../../res/Network/URL";
import { isAndroid, Logger } from "../../../res/Helper";
import useStore from "../../zustand/store";
import { Alert } from "react-native";
import Feed from "./Feed";
import {
  decrypt,
  decryptChatMessage,
  deriveAesKey,
  MasterDecrypt,
} from "../../utils/Utility";
import { useAppVisibility } from "../../../res/hooks/useAppVisibility";
import keys from "../../utils/keys";
import { withImagePreview } from "../../../res/HOC/withImagePreview";
import { useRealm } from "@realm/react";
import { useChatRooms } from "../../hooks/useChatRooms";
import { navigateToScreen } from "../../../res/navigation/rootNavigation";
import {
  createRoom,
  getChatRoomById,
  updateChatRoomMessage,
} from "../../realm/chatRoomUtils";
import Realm from "realm";
import { getData, saveData } from "../../utils/storage";
import { saveIncomingMessage, upsertMessage } from "../../realm/saveToRealm";
import { getSocket } from "../../utils/socket";

const ChatListScreen = (props: any) => {
  const { navigation, chatData } = props;
  const {
    setAllChat,
    allchat,
    user,
    searchValue,
    setUser,
    clearAllChat,
    isNotificationReceived,
    setIsNotificationReceived,
    setIsBlocked,
    tabIndex,
    setChatroomId,
  } = useStore();
  const [refreshing, setrefreshing] = useState(false);
  const { isForeground } = useAppVisibility();

  // Get Realm instance and chat rooms
  const realm = useRealm();
  const { chatRooms, loading, loadChatRooms, createOneOnOneRoom } =
    useChatRooms(realm, user?._id || "");

  // Function to sync rooms from server to local Realm
  const syncRoomsFromServer = async (serverRooms: any[], userId: string) => {
    Logger.log("syncing");
    if (!userId || !realm) return;

    try {
      serverRooms.forEach(async (serverRoom: any) => {
        // Check if room already exists in local Realm
        const existingRoom = realm.objectForPrimaryKey(
          "ChatRoom",
          serverRoom._id
        );
        Logger.log("existingRoom", existingRoom);
        if (!existingRoom) {
          Logger.log("Syncing new room from server:", serverRoom._id);

          const isGroup = !!serverRoom?.roomDetails?.isGroup;

          const participants: any[] = (
            serverRoom?.roomDetails?.participant_list || []
          ).map((item: any) => ({
            _id: item?.participant_details?._id,
            isBlocked: !!item?.isBlocked,
            participant_details: {
              _id: item?.participant_details?._id,
              name: item?.participant_details?.name,
              countryCode: item?.participant_details?.countryCode,
              phoneNumber: item?.participant_details?.phoneNumber,
              onlineStatus: !!item?.participant_details?.onlineStatus,
              isDelete: false,
              image: item?.participant_details?.image || "",
            },
          }));

          try {
            const room = await createRoom({
              realm,
              userId,
              roomId: serverRoom._id,
              chat_encryptedId: serverRoom.roomDetails?.chat_encryptedId,
              isGroup,
              groupName: isGroup
                ? serverRoom?.roomDetails?.groupName || ""
                : undefined,
              groupImage: isGroup
                ? serverRoom?.roomDetails?.image || ""
                : undefined,
              participants,
            });
            Logger.log("room result:", room);

            if (room) {
              console.log("Created chat room:", room._id);
              await loadChatRooms(realm);
            } else {
              Logger.log("Room creation failed - room is null/undefined");
            }
          } catch (error) {
            Logger.log("Error creating room from server sync:", error);
          }
        }
      });
    } catch (error) {
      Logger.log("Error syncing rooms from server:", error);
    }
  };
  useEffect(() => {
    _getUserDetails();
  }, []);

  // Refresh chat rooms when app comes to foreground or notification is received
  useEffect(() => {
    if (isForeground || isNotificationReceived) {
      if (user?._id && realm) {
        loadChatRooms(realm);
      }
      setIsNotificationReceived(false);
    }
  }, [isForeground, isNotificationReceived, user?._id, realm, loadChatRooms]);

  // Update allchat when chatRooms change
  useEffect(() => {
    Logger.log("chatRooms", chatRooms);
    if (chatRooms && chatRooms.length > 0) {
      // Include all rooms (groups and one-on-one)
      let filteredRooms = [...chatRooms];

      if (searchValue) {
        Logger.log("searchvalue", searchValue);
        const q = String(searchValue).toLowerCase();
        filteredRooms = filteredRooms.filter((room) => {
          const isGroup = !!room?.roomDetails?.isGroup;
          if (isGroup) {
            const groupName = String(
              room?.roomDetails?.groupName || ""
            ).toLowerCase();
            return groupName.includes(q);
          } else {
            const participantName = String(
              room?.roomDetails?.participant_list?.[0]?.participant_details
                ?.name || ""
            ).toLowerCase();
            return participantName.includes(q);
          }
        });
      }

      setAllChat(filteredRooms);
    } else {
      setAllChat([]);
    }
  }, [chatRooms, searchValue, setAllChat, user?._id, realm]);

  // Load chat rooms when user ID changes
  useEffect(() => {
    if (user?._id && realm) {
      loadChatRooms(realm);
    }
  }, [user?._id, realm]);

  const _getContactList = async (userId: string) => {
    try {
      // First, sync with server to get any new rooms
      const response = await NetworkManager.networkManagerInstance?.get(
        `${ROOMLIST}?search=${searchValue ?? ""}`,
        undefined,
        false
      );
      Logger.log("allchat response", response);

      if (response != undefined && response?.data?.list?.length > 0) {
        // Update local Realm with any new rooms from server
        await syncRoomsFromServer(response.data.list, userId);
      } else {
        try {
          // Safely clear all Realm data while instance is open
          realm.write(() => {
            realm.deleteAll();
          });
        } catch (e) {
          Logger.log("Realm wipe error", e);
        }
      }

      Logger.log(userId);
      if (userId) {
        // Load chat rooms from Realm (this will show all local rooms)
        await loadChatRooms(realm);
      } else {
        Logger.log("No user ID or realm available, skipping chat room load");
      }
    } catch (error) {
      Logger.log("error loading chat rooms from Realm", error);
    } finally {
      setrefreshing(false);
    }
  };

  const _getUserDetails = async () => {
    const localUserData = await getData("userData");
    await setUser(localUserData);
    await _getContactList(localUserData?._id);
    try {
      const userId = localUserData?._id;
      const syncKey = `undelivered_synced_${userId}`;
      const alreadySynced = await getData(syncKey);
      Logger.log("alreadySynced", alreadySynced);
      if (alreadySynced == null) {
        await _getUnDeliveredMessages(localUserData);
        await saveData(syncKey, true);
      }
    } catch (e) {
      Logger.log("undelivered first-run flag error", e);
    }
    // try {
    //   const response = await NetworkManager.networkManagerInstance?.get(
    //     USERDETAILS,
    //     undefined,
    //     false
    //   );
    //   Logger.log("user details", response);
    //   if (response != undefined) {
    //     setUser(response?.data);
    //     // Load chat rooms from Realm after getting user details
    //     if (response?.data?._id && realm) {
    //       //await loadChatRooms(realm);
    //     }
    //   }
    // } catch (error) {
    //   Logger.log(error);
    // }
  };

  const _getUnDeliveredMessages = async (localUserData: any) => {
    try {
      const response = await NetworkManager.networkManagerInstance?.get(
        UN_DELIVERED_MESAGES,
        undefined,
        false
      );
      Logger.log("un delivered messages", response);
      if (response != undefined && response.data.length > 0) {
        response.data.forEach((item: any) => {
          const {
            localId,
            roomId,
            senderId,
            sender_name,
            message,
            messageType,
            send_timeStamp,
            seen_details,
          } = item;
          const newMessage: any = {
            localId: localId,
            roomId: roomId,
            roomName: localUserData?.name,
            sender_name: localUserData?.name,
            senderId: senderId,
            message: message,
            messageType: messageType, // text,image,video,voice, doc, sticker
            send_timeStamp: send_timeStamp, // In seconds
            seen_details: seen_details,
          };
          const socket: any = getSocket();
          Logger.log("socketttt", socket);
          socket?.emit("ack_global_messages", item);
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
            senderName: sender_name || "",
            actionName: "",
          });
        });
      }
    } catch (error) {
      Logger.log(error);
    }
  };

  const _renderItem = (item: any) => {
    const { message_details, groupName, isGroup, groupImage } =
      item?.item?.roomDetails || {};
    const { message, lastMessageTime, messageType, unRead_count, senderId } =
      message_details || {};
    const chatKey = MasterDecrypt(item?.item?.roomDetails?.chat_encryptedId);
    const encryptedMessage = message;
    const decryptedMessage =
      messageType == "left"
        ? ""
        : message
        ? decrypt(encryptedMessage, chatKey)
        : "";
    const image = isGroup
      ? item?.item?.roomDetails?.image
      : item?.item?.roomDetails?.participant_list[0]?.participant_details
          ?.image;
    const { name } =
      item?.item?.roomDetails?.participant_list[0]?.participant_details || {};
    return (
      <ChatListCard
        name={name}
        groupImage={groupImage}
        lastMessage={decryptedMessage?.toString() ?? ""}
        imageUrl={image}
        senderId={senderId}
        time={lastMessageTime}
        messageType={messageType}
        unreadCount={unRead_count}
        groupName={groupName}
        isGroup={isGroup}
        onPress={() => {
          setIsBlocked(item?.item?.roomDetails?.participant_list[0].isBlocked);
          navigation.navigate(RouteNames.chatmessages, {
            chat_encryptedId: item?.item?.roomDetails?.chat_encryptedId,
            roomId: item?.item?._id,
            userId: item?.item?.userId,
            roomDetails: item?.item?.roomDetails,
            participantList: item?.item?.roomDetails?.participant_list,
            participantDetails: {
              ...item?.item?.roomDetails?.participant_list[0]
                .participant_details,
              isBlocked: item?.item?.roomDetails?.participant_list[0].isBlocked,
            },
          });
        }}
      />
    );
  };

  return (
    <AppView style={{}}>
      <AppList
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              _getContactList(user?._id);
            }}
          />
        }
        data={allchat}
        //ListFooterComponent={() => <Feed />}
        contentContainerStyle={{ paddingTop: isAndroid ? 2 : 5 }}
        renderItem={_renderItem}
      />
    </AppView>
  );
};

const styles = StyleSheet.create({});

export default ChatListScreen;
