import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
  ScrollView,
  Text,
  PermissionsAndroid,
} from "react-native";
import ChatListCard from "../../../res/components/ChatListCard";
import { AppList, AppView } from "../../../res/components/commonComponents";
import { RouteNames } from "../../../res/navigation/routenames";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import NetworkManager from "../../../res/Network/NetworkManager";
import {
  CONTACTLIST,
  CREATE_ROOM,
  DELIVERED_MSG,
  ROOMLIST,
  UN_DELIVERED_MESAGES,
  UPDATE_DB_DELIVERED_MSG,
  UPDATE_DB_SEEN_MSG,
  USERDETAILS,
  UTC_NOW,
} from "../../../res/Network/URL";
import { getContactName, isAndroid, Logger } from "../../../res/Helper";
import useStore from "../../zustand/store";
import { Alert } from "react-native";
import Feed from "./Feed";
import {
  addQueryParamsToUrl,
  decrypt,
  decryptChatMessage,
  deriveAesKey,
  MasterDecrypt,
} from "../../utils/Utility";
import { useAppVisibility } from "../../../res/hooks/useAppVisibility";
import keys from "../../utils/keys";
import { withImagePreview } from "../../../res/HOC/withImagePreview";
import { useQuery, useRealm } from "@realm/react";
import { useChatRooms } from "../../hooks/useChatRooms";
import { navigateToScreen } from "../../../res/navigation/rootNavigation";
import {
  createRoom,
  createRoomForRecipient,
  deleteChatRoom,
  getChatRoomById,
  updateChatRoomMessage,
} from "../../realm/chatRoomUtils";
import Realm from "realm";
import { getData, removeData, saveData } from "../../utils/storage";
import {
  deleteMessagesFromRealm,
  markDeliveredByLocalId,
  markSeenByLocalId,
  saveIncomingMessage,
  updateMessageStatus,
  upsertMessage,
} from "../../realm/saveToRealm";
import { getSocket } from "../../utils/socket";
import { ChatRoom } from "../../realm/realmSchema";
import Contacts from "react-native-contacts";
import useNetworkStatus from "../../../res/hooks/useNetworkStatus";

const ChatListScreen = (props: any) => {
  const { navigation, chatData, onRefresh } = props;
  const {
    setAllChat,
    allchat,
    user,
    searchValue,
    setSearchValue,
    setUser,
    clearAllChat,
    isNotificationReceived,
    isGroupNotificationReceived,
    setIsNotificationReceived,
    setIsBlocked,
    tabIndex,
    setHasContactsPermission,
    setChatroomId,
  } = useStore();
  const [refreshing, setrefreshing] = useState(false);
  const { isForeground } = useAppVisibility();
  const [serverTime, setServerTime] = useState<number | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [senderDisplayName, setSenderDisplayName] = useState("");
  const isConnected = useNetworkStatus();

  // Get Realm instance and chat rooms
  const realm = useRealm();
  //const { loadChatRooms } = useChatRooms(realm, user?._id || "");
  const chatRooms = useQuery<ChatRoom>("ChatRoom").sorted(
    "lastMessageTime",
    true
  );
  // Function to sync rooms from server to local Realm
  const syncRoomsFromServer = async (serverRooms: any[], userId: string) => {
    if (!userId || !realm) return;
    Logger.log("syncing");
    try {
      for (const serverRoom of serverRooms) {
        const existingRoom = realm.objectForPrimaryKey(
          "ChatRoom",
          serverRoom._id
        );
        const serverRoomIds = serverRooms.map((r) => r._id);

        //  Step 2: get all local chat rooms
        const localRooms = realm.objects("ChatRoom");
        const localRoomIds = localRooms.map((r: any) => r._id);

        // Step 3: delete rooms not present in server
        const toDelete = localRoomIds.filter(
          (id: string) => !serverRoomIds.includes(id)
        );
        if (toDelete.length) {
          toDelete.forEach((id) => {
            deleteChatRoom(realm, id);
          });
          Logger.log("Deleted rooms:", toDelete);
        }
        const isGroup = !!serverRoom?.roomDetails?.isGroup;
        const roomDetails = existingRoom?.roomDetails as any;
        Logger.log("existing", existingRoom);
        if (existingRoom) {
          // Cast to 'any' to resolve 'unknown' type error

          const participants = (
            serverRoom?.roomDetails?.participant_list || []
          ).map((item: any) => ({
            _id: item?.participant_details?._id,
            isBlocked: item?.isBlocked,
            participant_details: {
              _id: item?.participant_details?._id,
              name: item?.participant_details?.name ?? "",
              countryCode: item?.participant_details?.countryCode,
              phoneNumber: item?.participant_details?.phoneNumber,
              onlineStatus: !!item?.participant_details?.onlineStatus,
              isDelete: false,
              image: item?.participant_details?.image || "",
            },
          }));

          try {
            realm.write(() => {
              const roomDetails = existingRoom.roomDetails as any; // Cast to 'any' to resolve 'unknown' type error
              roomDetails.isGroup = isGroup;
              roomDetails.groupName = isGroup
                ? serverRoom?.roomDetails?.groupName || ""
                : "";

              roomDetails.image = serverRoom?.roomDetails?.image || "";

              roomDetails.chat_encryptedId =
                serverRoom?.roomDetails?.chat_encryptedId ||
                roomDetails.chat_encryptedId;
              roomDetails.participant_list = participants as any;
              roomDetails.created_by = serverRoom?.addBy || "";
              const md = roomDetails?.message_details || {};
              if (md) {
                roomDetails.message_details = {
                  lastMessageTime: Number(
                    roomDetails.message_details?.lastMessageTime ?? 0
                  ),
                  senderId: String(
                    md.senderId ?? roomDetails.message_details?.senderId ?? ""
                  ),
                  message: String(roomDetails.message_details?.message ?? ""),
                  messageType: String(
                    md.messageType ??
                      roomDetails.message_details?.messageType ??
                      "text"
                  ),
                  unRead_count: Number(
                    md.unRead_count ??
                      roomDetails.message_details?.unRead_count ??
                      0
                  ),
                  sender_phoneNumber: String(
                    roomDetails.participant_list[0]?.participant_details
                      ?.phoneNumber ?? ""
                  ),
                  senderName: String(
                    md.senderName ??
                      roomDetails.message_details?.senderName ??
                      ""
                  ),
                  actionName: String(
                    md.actionName ??
                      roomDetails.message_details?.actionName ??
                      ""
                  ),
                } as any;

                existingRoom.lastMessageTime = Number(
                  roomDetails.message_details.lastMessageTime || 0
                );
              }
            });
          } catch (e) {
            Logger.log("update existing room error", e);
          }
        } else {
          Logger.log(
            "syncRoomsFromServer: skipping creation for non-existing room",
            serverRoom._id
          );
          if (isGroup && serverRoom?.addBy == userId) {
            createRoomForRecipient(
              realm,
              userId,
              serverRoom?.roomDetails?.participant_list,
              serverRoom?._id,
              isGroup,
              serverRoom?.roomDetails?.groupName,
              serverRoom?.roomDetails?.image,
              serverRoom?.roomDetails?.chat_encryptedId,
              serverRoom?.roomDetails?.lastMessageTime,
              serverRoom?.roomDetails?.created_by
            );
          }
        }
      }
    } catch (error) {
      Logger.log("Error syncing rooms from server:", error);
    }
  };

  const _getStoreServerTime = async () => {
    const serverTime = await getData("serverTime");
    Logger.log("Retrieved serverTime from storage:", serverTime);
    if (serverTime && !isNaN(Number(serverTime))) {
      setServerTime(Number(serverTime));
    }
  };

  useEffect(() => {
    !isConnected && _getStoreServerTime();
  }, [isConnected]);

  useFocusEffect(
    useCallback(() => {
      removeData("localRoomData");
      setSearchValue("");
      // Load serverTime from storage first (synchronously available), then fetch fresh from API
      _getStoreServerTime();
      _getServerTime();
    }, [])
  );

  const _getServerTime = async () => {
    try {
      const res = await NetworkManager?.networkManagerInstance?.get(
        UTC_NOW,
        undefined,
        false
      );
      Logger.log("utc now", res);
      if (res?.utc && !isNaN(Number(res.utc))) {
        setServerTime(Number(res.utc));
        saveData("serverTime", Number(res.utc));
      }
    } catch (error) {
      Logger.log("Error fetching server time:", error);
      // Try to load from storage if API call fails
      await _getStoreServerTime();
    }
  };
  useEffect(() => {
    _getUserDetails();
  }, [isNotificationReceived]);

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
      }

      Logger.log(userId);
      if (userId) {
        // Load chat rooms from Realm (this will show all local rooms)
        if (realm && !realm.isClosed) {
          //await loadChatRooms(realm);
        }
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
    localUserData.loginKey == 2
      ? null
      : await _getUnDeliveredMessages(localUserData);
    // try {
    //   const userId = localUserData?._id;
    //   const syncKey = `undelivered_synced_${userId}`;
    //   const alreadySynced = await getData(syncKey);
    //   Logger.log("alreadySynced", alreadySynced);
    //   if (!alreadySynced) {
    //     await _getUnDeliveredMessages(localUserData);
    //     await saveData(syncKey, true);
    //   }
    // } catch (e) {
    //   Logger.log("undelivered first-run flag error", e);
    // }
    try {
      const response = await NetworkManager.networkManagerInstance?.get(
        USERDETAILS,
        undefined,
        false
      );
      Logger.log("user details", response);
      if (response != undefined) {
        setUser(response?.data);
        // Load chat rooms from Realm after getting user details
        if (response?.data?._id && realm && !realm.isClosed) {
          //await loadChatRooms(realm);
        }
      }
    } catch (error) {
      Logger.log(error);
    }
  };

  const _getUnDeliveredMessages = async (localUserData: any) => {
    try {
      const response = await NetworkManager.networkManagerInstance?.get(
        UN_DELIVERED_MESAGES,
        undefined,
        false
      );
      Logger.log("un delivered messages", response);
      if (response?.code == 200) {
        if (response?.data?.length > 0) {
          response.data.forEach(async (item: any) => {
            if (item.messageType == "delete_msg") {
              const ids = [];
              ids.push(item.localId);
              const socket: any = getSocket();
              Logger.log("socketttt", socket);
              socket?.emit("ack_global_messages", item);
              deleteMessagesFromRealm(realm, ids);
              return;
            }

            if (item.messageType == "removed" && item?.actionId == user?._id) {
              deleteChatRoom(realm, String(item?.roomId));
            }

            const {
              localId,
              roomId,
              senderId,
              sender_name,
              message,
              messageType,
              send_timeStamp,
              _id,
              isGroup,
              image,
              groupImage,
              sender_phoneNumber,
              roomName,
              actionId,
              chatkeyId,
              seen_details,
              mediaType,
              media_name,
              media_duration,
              addedTo_name,
              receiverPhoneNumber,
            } = item;
            const contactName = await _getContactName(
              receiverPhoneNumber ?? sender_phoneNumber
            );
            const senderContactName = await _getSenderContactName(
              sender_phoneNumber
            );
            const newMessage: any = {
              localId: localId,
              roomId: roomId,
              roomName: localUserData?.name,
              sender_name: !isGroup
                ? sender_name
                : senderContactName == ""
                ? sender_phoneNumber
                : senderContactName,
              senderId: senderId,
              isDownloaded: messageType == "text" ? true : false,
              message: message,
              messageType: messageType, // text,image,video,voice, doc, sticker
              send_timeStamp: send_timeStamp, // In seconds
              seen_details: [],
              addedTo_name: isGroup
                ? actionId == user?._id
                  ? "You"
                  : contactName == ""
                  ? receiverPhoneNumber
                  : contactName
                : "",
              sender_phoneNumber: sender_phoneNumber ?? receiverPhoneNumber,
              receiverPhoneNumber: receiverPhoneNumber ?? sender_phoneNumber,
              mediaType: mediaType,
              media_name: media_name,
              media_duration: media_duration ?? "",
            };
            const socket: any = getSocket();
            Logger.log("socketttt", socket);
            socket?.emit("ack_global_messages", item);

            const existing = realm.objectForPrimaryKey(
              "Message",
              String(localId)
            );
            if (existing) return;
            if (!roomId || !localId) return;
            const existingRoom = realm.objectForPrimaryKey("ChatRoom", roomId);
            if (!existingRoom) {
              const participants = [
                {
                  _id: _id,
                  isBlocked: false,
                  participant_details: {
                    _id: senderId,
                    name: roomName,
                    countryCode: "+91",
                    phoneNumber: sender_phoneNumber,
                    onlineStatus: true,
                    isDelete: false,
                    image: isGroup ? groupImage : image,
                  },
                },
              ];
              if (messageType == "added" && item.actionId == user?._id) {
                const room = await createRoomForRecipient(
                  realm,
                  user?._id,
                  participants,
                  roomId,
                  isGroup,
                  roomName || "",
                  groupImage || "",
                  chatkeyId || "",
                  send_timeStamp,
                  senderId
                );
                Logger.log("room created", room);
              } else {
                if (
                  messageType == "text" ||
                  messageType == "image" ||
                  messageType == "video" ||
                  messageType == "voice" ||
                  messageType == "doc"
                ) {
                  const room = await createRoomForRecipient(
                    realm,
                    user?._id,
                    participants,
                    roomId,
                    isGroup,
                    roomName || "",
                    groupImage || "",
                    chatkeyId || "",
                    send_timeStamp,
                    senderId
                  );
                  Logger.log("room created", room);
                }
              }
            }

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
              senderName: !isGroup
                ? sender_name
                : senderContactName == ""
                ? sender_phoneNumber
                : senderContactName,
              sender_phoneNumber: sender_phoneNumber ?? receiverPhoneNumber,
              actionName: isGroup
                ? actionId == user?._id
                  ? "You"
                  : contactName == ""
                  ? receiverPhoneNumber
                  : contactName
                : "",
            });
          });
        }

        if (response?.delivery_msgList?.length > 0) {
          response?.delivery_msgList.forEach((item: any) => {
            const { localId, roomId, senderId, toId } = item;
            updateMessageStatus({
              realm,
              roomId: roomId,
              participantId: senderId,
              newStatus: "delivered",
              localId: localId,
            });
            // markDeliveredByLocalId(
            //   realm,
            //   String(localId),
            //   String(senderId),
            //   true
            // );
            _updateDBDeliveredMsg();
          });
        }

        if (response?.seen_msgList?.length > 0) {
          response?.seen_msgList.forEach((item: any) => {
            const { localId, senderId, roomId } = item;
            updateMessageStatus({
              realm,
              roomId: roomId,
              participantId: senderId,
              newStatus: "seen",
              localId: localId,
            });
            //markSeenByLocalId(realm, String(localId), String(senderId), true);
            _updateDBSeenMsg(item);
          });
        }

        //await loadChatRooms(realm);
      }
    } catch (error) {
      Logger.log(error);
    }
  };

  const _getContactName = async (phoneNumber: string) => {
    const contactName = await getContactName(phoneNumber, getData);
    setDisplayName(contactName);
    return contactName;
  };
  const _getSenderContactName = async (phoneNumber: string) => {
    const contactName = await getContactName(phoneNumber, getData);
    setSenderDisplayName(contactName);
    return contactName;
  };
  const _updateDBSeenMsg = async (data: any) => {
    const queryParams = {
      senderId: data?.receiverId,
      roomId: data?.roomId,
    };
    const res = await NetworkManager?.networkManagerInstance?.get(
      addQueryParamsToUrl(UPDATE_DB_SEEN_MSG, queryParams),
      undefined,
      false
    );
    Logger.log("_updateDBSeenMsg ress", res);
  };

  const _updateDBDeliveredMsg = async () => {
    const res = await NetworkManager?.networkManagerInstance?.get(
      DELIVERED_MSG,
      undefined,
      false
    );
    Logger.log("_updateDBDeliveredMsg ress", res);
  };

  const _renderItem = (item: any) => {
    const { message_details, groupName, isGroup, groupImage, _id } =
      item?.item?.roomDetails || {};
    const {
      message,
      lastMessageTime,
      messageType,
      unRead_count,
      senderId,
      actionName,
      senderName,
      sender_phoneNumber,
    } = message_details || {};
    const chatKey = MasterDecrypt(item?.item?.roomDetails?.chat_encryptedId);
    const encryptedMessage = message;
    const decryptedMessage =
      messageType == "left" ||
      messageType == "added" ||
      messageType == "removed"
        ? message
        : message
        ? decrypt(encryptedMessage, chatKey)
        : "";
    const image = isGroup
      ? item?.item?.roomDetails?.image
      : item?.item?.roomDetails?.participant_list[0]?.participant_details
          ?.image;
    const { name } =
      item?.item?.roomDetails?.participant_list[0]?.participant_details || {};
    const phoneNumber = isGroup
      ? sender_phoneNumber
      : item?.item?.roomDetails?.participant_list[0]?.participant_details
          ?.phoneNumber;
    const participantId =
      item?.item?.roomDetails?.participant_list[0]?.participant_details?._id;
    return (
      <ChatListCard
        name={name}
        userId={item?.item?.userId}
        roomId={_id}
        participantId={participantId}
        serverTime={serverTime}
        senderPhone={phoneNumber}
        senderName={senderName}
        actionName={actionName}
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
          // item?.item?.roomDetails.isGroup
          //   ? setIsBlocked(false)
          //   : setIsBlocked(
          //       item?.item?.roomDetails?.participant_list?.[0]?.isBlocked ||
          //         false
          //     );
          navigation.navigate(RouteNames.chatmessages, {
            chat_encryptedId: item?.item?.roomDetails?.chat_encryptedId,
            roomId: item?.item?._id,
            userId: user?._id,
            roomDetails: item?.item?.roomDetails,
            participantList: item?.item?.roomDetails?.participant_list,
            participantDetails: {
              ...item?.item?.roomDetails?.participant_list?.[0]
                ?.participant_details,
              isGroup: item?.item?.roomDetails?.isGroup,
              isBlocked:
                item?.item?.roomDetails?.participant_list?.[0]?.isBlocked,
            },
          });
        }}
      />
    );
  };

  const filteredRooms = useMemo(() => {
    if (!searchValue) return chatRooms;
    const q = searchValue.toLowerCase();
    return chatRooms.filter((room) => {
      // Search in group name for group chats
      if (room.roomDetails?.isGroup) {
        const groupName = room.roomDetails.groupName?.toLowerCase() || "";
        if (groupName.includes(q)) return true;
      } else {
        // Search in participant name for individual chats
        const name =
          room.roomDetails?.participant_list?.[0]?.participant_details?.name ||
          "";
        if (name.toLowerCase().includes(q)) return true;
      }
      // Search in participant phone number
      const phoneNumber =
        room.roomDetails?.participant_list?.[0]?.participant_details
          ?.phoneNumber || "";
      if (phoneNumber.toLowerCase().includes(q)) return true;
      // Search in message content
      const message = room.roomDetails?.message_details?.message || "";
      if (message) {
        // Decrypt message if it's encrypted
        const chatKey = MasterDecrypt(room?.roomDetails?.chat_encryptedId);
        const decryptedMessage =
          room.roomDetails?.message_details?.messageType === "left" ||
          room.roomDetails?.message_details?.messageType === "added" ||
          room.roomDetails?.message_details?.messageType === "removed"
            ? message
            : decrypt(message, chatKey);

        if (
          decryptedMessage &&
          typeof decryptedMessage === "string" &&
          decryptedMessage.toLowerCase().includes(q)
        ) {
          return true;
        }
      }

      return false;
    });
  }, [chatRooms, searchValue, isNotificationReceived]);
  Logger.log("chatrooms", filteredRooms);
  return (
    <AppView style={{}}>
      <AppList
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setSearchValue("");
              const status = await PermissionsAndroid.check(
                PermissionsAndroid.PERMISSIONS.READ_CONTACTS
              );
              if (status) {
                setHasContactsPermission(true);
              }
              _getUserDetails();
            }}
          />
        }
        data={
          Array.isArray(filteredRooms)
            ? filteredRooms
            : Array.from(filteredRooms)
        }
        //ListFooterComponent={() => <Feed />}
        contentContainerStyle={{ paddingTop: isAndroid ? 2 : 5 }}
        renderItem={_renderItem}
      />
    </AppView>
  );
};

const styles = StyleSheet.create({});

export default ChatListScreen;
