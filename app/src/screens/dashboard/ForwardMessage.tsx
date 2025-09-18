import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  AppButton,
  AppIcon,
  AppList,
  AppSafeArea,
  AppText,
  AppView,
  AuthHeader,
} from "../../../res/components/commonComponents";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import {
  getBestNumber,
  isAndroid,
  Logger,
  splitNumber,
} from "../../../res/Helper";
import useStore from "../../zustand/store";
import ChatListCard from "../../../res/components/ChatListCard";
import { RouteNames } from "../../../res/navigation/routenames";
import SelectContact from "../../../res/assets/svg/selectcontact.svg";
import { getSocket, initSocket } from "../../utils/socket";
import { CREATE_ROOM, SOCKET_URL, UTC_NOW } from "../../../res/Network/URL";
import { saveData } from "../../utils/storage";
import { Socket } from "socket.io-client";
import NetworkManager from "../../../res/Network/NetworkManager";
import { upsertMessage } from "../../realm/saveToRealm";
import { useQuery, useRealm } from "@realm/react";
import { updateChatRoomMessage } from "../../realm/chatRoomUtils";
import { encrypt, MasterDecrypt } from "../../utils/Utility";
import useNetworkStatus from "../../../res/hooks/useNetworkStatus";
import { useChatUpload } from "../../../res/hooks/useChatUpload";
import { ChatRoom } from "../../realm/realmSchema";
import { CONTACT_LIST } from "../../../res/Network/URL";
import Contacts from "react-native-contacts";
import { apptheme } from "../../../res/Theme/theme";
import ContactIcon from "../../../res/assets/svg/contactpic.svg";
import { useChatRooms } from "../../hooks/useChatRooms";

interface BackendUser {
  _id: string;
  name: string;
  phoneNumber: string;
  participants_exists: boolean;
  participants_exists_message?: string;
  image?: string;
}
const ForwardMessage = ({ navigation, route }: any) => {
  Logger.log("route", route);
  const selectedMessages = route?.params?.selectedMessage;
  Logger.log("selectedMessages", selectedMessages);
  const theme = useContext(ThemeContext);
  const { allchat, user } = useStore();
  const socketRef = useRef<Socket | null>(null);
  const [selectedContacts, setSelectedContacts] = useState<any[]>([]);
  const [selectedOtherContacts, setSelectedOtherContacts] = useState<any[]>([]);

  const realm = useRealm();
  const isConnected = useNetworkStatus();
  const { uploadChatMedia, uploadedUrl, upload_Url } = useChatUpload();
  const [contacts, setContacts] = useState<any>([]);
  const chatRooms = useQuery<ChatRoom>("ChatRoom").sorted(
    "lastMessageTime",
    true
  );
  const userId = user?._id; // Get this from your auth state
  const { createOneOnOneRoom } = useChatRooms(realm, userId);

  useEffect(() => {
    _socketConnect();
    _getContactList();
  }, []);
  const _getContactList = async () => {
    const url = `${CONTACT_LIST}`;
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        url,
        undefined,
        false
      );
      Logger.log("contact list response", res);
      if (res != undefined) {
        if (isAndroid) {
          Contacts.getAll()
            .then((allContacts) => {
              const cleaned = allContacts.map((c) => {
                const best = getBestNumber(c.phoneNumbers);
                const { countryCode, number } = splitNumber(best);

                return {
                  id: c.recordID,
                  name: c.displayName,
                  countryCode,
                  number,
                  thumbnailPath: c.thumbnailPath,
                };
              });
              const uniqueContacts = Array.from(
                new Map(
                  cleaned.map((c) => [c.countryCode + c.number, c])
                ).values()
              );
              const sorted = uniqueContacts.sort((a, b) => {
                if (a?.name! < b?.name!) return -1;
                if (a?.name! > b?.name!) return 1;
                return 0;
              });

              Logger.log("sorted", sorted);
              const userMap = new Map<string, BackendUser>(
                res?.data?.list?.map((u: any) => [u.phoneNumber, u])
              );

              const registeredContacts = sorted
                .map((c: any) => {
                  const match = userMap.get(c.number);
                  if (match) {
                    return {
                      ...c,
                      _id: match._id,
                      sirenName: match.name,
                      participants_exists: match.participants_exists,
                      participants_exists_message:
                        match.participants_exists_message,
                      isRegistered: true,
                      isSelected: false,
                    };
                  }
                  return null;
                })
                .filter(Boolean);

              const filteredRooms = registeredContacts.filter(
                (contact: any) =>
                  // keep only those contacts that are NOT present in chatRooms
                  !chatRooms.some((room) =>
                    room.roomDetails.isGroup
                      ? null
                      : room.roomDetails?.participant_list?.some(
                          (p: any) => p.participant_details._id === contact._id
                        )
                  )
              );

              Logger.log("filteredRooms", filteredRooms);
              setContacts(filteredRooms);
            })

            .catch((error) => {
              console.error("Permission error: ", error);
            });
        } else {
          Contacts.getAll()
            .then((allContacts) => {
              const cleaned = allContacts.map((c) => {
                const best = getBestNumber(c.phoneNumbers);
                const { countryCode, number } = splitNumber(best);
                return {
                  id: c.recordID,
                  name: c.givenName,
                  countryCode,
                  number,
                  thumbnailPath: c.thumbnailPath,
                  isSelected: false,
                };
              });
              const uniqueContacts = Array.from(
                new Map(
                  cleaned.map((c) => [c.countryCode + c.number, c])
                ).values()
              );
              const sorted = uniqueContacts.sort((a, b) => {
                if (a?.name! < b?.name!) return -1;
                if (a?.name! > b?.name!) return 1;
                return 0;
              });

              Logger.log("sorted", sorted);
              const userMap = new Map<string, BackendUser>(
                res?.data?.list?.map((u: any) => [u.phoneNumber, u])
              );

              const registeredContacts = sorted
                .map((c: any) => {
                  const match = userMap.get(c.number);
                  if (match) {
                    return {
                      ...c,
                      userId: match._id,
                      sirenName: match.name,
                      participants_exists: match.participants_exists,
                      participants_exists_message:
                        match.participants_exists_message,
                      isRegistered: true,
                      isSelected: false,
                      image: match.image,
                    };
                  }
                  return null;
                })
                .filter(Boolean);

              const filteredRooms = registeredContacts.filter(
                (contact: any) =>
                  // keep only those contacts that are NOT present in chatRooms
                  !chatRooms.some((room) =>
                    room.roomDetails.isGroup
                      ? null
                      : room.roomDetails?.participant_list?.some(
                          (p: any) => p.participant_details._id === contact._id
                        )
                  )
              );

              Logger.log("filteredRooms", filteredRooms);
              setContacts(filteredRooms);
            })
            .catch((e) => console.log(e));
        }
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  const _socketConnect = async () => {
    const socket = await getSocket(); //initSocket(`${SOCKET_URL}?userId=${userId}`);
    Logger.log("sssss", socket);
    if (socket == null || socket?.connected == false) {
      const socket = initSocket(`${SOCKET_URL}?userId=${user._id}`);
      socket.on("connect", () => {
        Logger.log("Socket connected!");
        socketRef.current = socket;
      });
    } else {
      socketRef.current = socket;
    }
  };

  const _toggleSelectContact = (item: any) => {
    const roomId = item?.item?._id;

    setSelectedContacts((prev) => {
      if (prev.some((c) => c._id === roomId)) {
        // remove if already selected
        return prev.filter((c) => c._id !== roomId);
      } else {
        // add new selection
        return [...prev, item.item];
      }
    });
  };

  const _toggleSelectOtherContact = (item: any) => {
    const userId = item?._id;

    setSelectedOtherContacts((prev) => {
      if (prev.some((c) => c._id === userId)) {
        // remove if already selected
        return prev.filter((c) => c._id !== userId);
      } else {
        // add new selection
        return [...prev, item];
      }
    });
  };

  const _send = async () => {
    const merge = [...selectedContacts, ...selectedOtherContacts];
    Logger.log("merge", merge);
    const finalMerge = await Promise.all(
      merge.map(async (ele: any) => {
        if (ele?.roomDetails?._id) {
          const data = {
            roomId: ele?._id,
            roomType: ele?.isGroup ? "group" : "one-to-one",
          };
          saveData("localRoomData", data);
          socketRef.current?.emit("join_room", data);
          return {
            ...ele,
          };
        } else {
          return await _createRoom(ele);
        }
      })
    );

    //  This runs only after every _createRoom (and join_room) is done
    _sendForwardMessages(finalMerge);
  };

  const _createRoom = async (userDetails: any) => {
    const param = {
      participantId: userDetails?._id, // Required
    };

    try {
      const response = await NetworkManager.networkManagerInstance?.post(
        CREATE_ROOM,
        param,
        true
      );
      Logger.log("create room response", response);
      if (response != undefined) {
        if (response?.code == 201) {
          const data = {
            roomId: response?.data?.uniqueId,
            roomType: "one-to-one",
          };
          saveData("localRoomData", data);
          socketRef.current?.emit("join_room", data);

          return _createOneOnOneRoom(
            userDetails,
            response?.data?.uniqueId,
            response?.data?.chat_encryptedId,
            userDetails
          );
        } else {
          const data = {
            roomId: response?.data?.roomId,
            roomType: "one-to-one",
          };
          saveData("localRoomData", data);
          socketRef.current?.emit("join_room", data);

          return _createOneOnOneRoom(
            userDetails,
            response?.data?.roomId,
            response?.data?.chat_encryptedId,
            userDetails
          );
        }
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  const _createOneOnOneRoom = async (
    contact: any,
    roomId: any,
    chat_encryptedId: any,
    item: any
  ) => {
    Logger.log("contact", contact);

    const participantDetails = {
      _id: contact._id,
      name: contact.name,
      countryCode: contact.countryCode,
      phoneNumber: contact.number,
      onlineStatus: false, // Default to true
      isDelete: false,
      image: contact.thumbnailPath || "",
    };

    Logger.log("participantDetails", participantDetails);

    try {
      const room = await createOneOnOneRoom(
        realm,
        participantDetails,
        roomId,
        chat_encryptedId
      );
      Logger.log("room result:", room);

      if (room) {
        setSelectedOtherContacts((prev) =>
          prev.map((contact) => ({
            ...contact,
            roomDetails: {
              _id: roomId,
              chat_encryptedId: chat_encryptedId,
              isGroup: false,
            },
          }))
        );
        console.log("Created chat room:", room._id);
        return {
          ...contact,
          roomDetails: {
            _id: roomId,
            chat_encryptedId: chat_encryptedId,
            isGroup: false,
          },
        };
      } else {
        Logger.log("Room creation failed - room is null/undefined");
      }
    } catch (error) {
      Logger.log("Error in handleContactPress:", error);
    }
  };

  const generateLocalId = () =>
    `${Date.now()}-${Math.floor(Math.random() * 100000)}`;

  const _sendForwardMessages = async (merge: any) => {
    // get server UTC once before loop
    const res = await NetworkManager?.networkManagerInstance?.get(
      UTC_NOW,
      undefined,
      false
    );
    const serverTime = res?.utc;
    Logger.log("UTC_NOW", serverTime);
    try {
      for (const contact of merge) {
        Logger.log("contact loop", contact);
        const targetChatKey = MasterDecrypt(
          contact?.roomDetails?.chat_encryptedId
        );

        const roomId = contact?.roomDetails?._id;
        const isGroup = contact?.roomDetails?.isGroup || false;
        const groupName = contact?.roomDetails?.groupName || "";
        const participantList = contact?.roomDetails?.participant_list || [
          contact,
        ];
        Logger.log("participantList", participantList);
        Logger.log("isGroup", isGroup);
        for (const msg of selectedMessages) {
          if (msg.messageType === "text") {
            // 🔹 Forward TEXT messages (your existing logic)
            const encryptedForRecipient = encrypt(msg.plainText, targetChatKey);

            let seen_details: any[] = [];
            if (isGroup) {
              seen_details = participantList?.map((p: any) => ({
                participantId: p?.participant_details?._id ?? contact?._id,
                status: "pending",
                ack_status: false,
              }));
            } else {
              seen_details = [
                {
                  participantId: String(
                    contact?.roomDetails?.participant_list?.[0]?._id ??
                      contact[0]?._id
                  ),
                  status: "pending",
                  ack_status: false,
                },
              ];
              console.log("seen_details", seen_details);
            }

            const localId = generateLocalId();

            const newMessage: any = {
              localId,
              roomId,
              sender_name: user?.name || "",
              roomName: isGroup ? groupName : user?.name || "",
              sender_phoneNumber: isGroup ? "" : msg?.sender_phoneNumber || "",
              senderId: user?._id,
              message: encryptedForRecipient,
              messageType: "text",
              send_timeStamp: serverTime,
              seen_details,
              isForwarded: true,
            };

            const socketMessage: any = {
              chatkeyId: contact.roomDetails?.chat_encryptedId,
              localId,
              roomId,
              sender_name: user?.name || "",
              isForwarded: true,
              sender_phoneNumber: isGroup
                ? ""
                : user?.countryCode + user?.phoneNumber || "",
              roomName: isGroup ? groupName : user?.name || "",
              senderId: user?._id,
              message: encryptedForRecipient,
              messageType: "text",
              seen_details: seen_details.map((d) => ({
                ...d,
                status: "un_delivered",
                ack_status: false,
              })),
            };

            try {
              upsertMessage(realm, newMessage);
              updateChatRoomMessage(realm, roomId, {
                sender_phoneNumber: isGroup
                  ? ""
                  : msg?.sender_phoneNumber || "",
                lastMessageTime: serverTime,
                senderId: user?._id,
                message: encryptedForRecipient,
                messageType: "text",
                unRead_count: 0,
                senderName: user?.name || "",
                actionName: "",
              });
            } catch (error) {
              Logger.log("Realm write error:", error);
            }

            socketRef.current?.emit(
              "send_messages",
              socketMessage,
              (ack: any) => {
                Logger.log("ack", ack);
                try {
                  const message = realm.objectForPrimaryKey("Message", localId);
                  if (message) {
                    const seenDetails = message.seen_details as any[];
                    realm.write(() => {
                      message.seen_details = seenDetails.map((d: any) => ({
                        ...d,
                        status: "un_delivered",
                        ack_status: false,
                      }));
                    });
                  }
                } catch (error) {
                  Logger.log("Error updating forwarded msg status:", error);
                }
              }
            );
          } else {
            // 🔹 Forward MEDIA messages (re-upload flow)
            forwardMedia(
              msg, // original message
              roomId,
              targetChatKey,
              isGroup,
              participantList,
              serverTime,
              contact
            );
          }
        }
      }
    } catch (error) {
      Logger.log("forward error", error);
    }
    // Navigate back after sending
    navigation.goBack();
  };
  const forwardMedia = (
    msg: any,
    roomId: string,
    targetChatKey: any,
    isGroup: boolean,
    participantList: [],
    serverTime: number,
    contact: any
  ) => {
    addToChatAndQueue([
      {
        msg: msg,
        uri: msg.plainText,
        name: msg.media_name,
        type: msg.messageType,
        roomId,
        targetChatKey,
        serverTime,
        isGroup,
        participantList,
        contact,
      },
    ]);
  };
  // Queue to track pending uploads
  let uploadQueue: any[] = [];
  let isUploading = false;
  const addToChatAndQueue = (
    files: {
      msg: any;
      uri: string;
      name: string;
      type: string;
      roomId: string;
      targetChatKey: any;
      serverTime: number;
      isGroup: boolean;
      participantList: [];
      contact: any;
    }[]
  ) => {
    const newMessages = files.map((file) => {
      const tempId = Date.now().toString() + Math.random();
      const encryptedForRecipient = encrypt(file.uri, file?.targetChatKey);
      return {
        localId: tempId,
        sender_phoneNumber: file?.isGroup
          ? ""
          : file?.msg?.sender_phoneNumber || "",
        roomId: file?.roomId,
        mediaType: file?.msg?.mediaType,
        message: encryptedForRecipient, // local path
        media_name: file.name,
        messageType: file?.msg?.messageType,
        senderId: user?._id,
        sender_name: user?.name,
        roomName: "",
        send_timeStamp: file?.serverTime,
        uploadStatus: "uploading", // show loader,
        isDownloaded: true,
        isForwarded: true,
      };
    });

    // Add to upload queue
    uploadQueue.push(
      ...newMessages.map((m: any, i: number) => ({ ...m, file: files[i] }))
    );

    // Start uploader if not running
    if (!isUploading)
      processQueue(
        files[0]?.msg,
        files[0]?.isGroup,
        files[0]?.participantList,
        files[0]?.contact,
        files[0]?.targetChatKey,
        files[0]?.roomId,
        files[0]?.serverTime
      );
  };

  const processQueue = async (
    msg: any,
    isGroup: boolean,
    participantList: [],
    contact: any,
    chatKey: string,
    roomId: string,
    serverTime: number
  ) => {
    if (uploadQueue.length === 0) {
      isUploading = false;
      return;
    }
    isUploading = true;
    let seen_details: any[] = [];

    if (isGroup) {
      // group case: build seen_details for all participants
      seen_details = participantList.map((p: any) => ({
        participantId: p?.participant_details?._id ?? p?._id,
        status: "pending", // Always start with pending, will be updated on ACK
        ack_status: false,
      }));
    } else {
      // one-to-one case
      seen_details = [
        {
          participantId:
            contact?.roomDetails?.participant_list?.[0]?._id || contact?._id,
          status: "pending", // Always start with pending, will be updated on ACK
          ack_status: false,
        },
      ];
    }
    const item = uploadQueue.shift();
    const localMessage = {
      ...item,
      message: encrypt(item.file.uri, chatKey),
      uploadStatus: "uploading",
      isDownloaded: true,
      seen_details,
    };
    upsertMessage(realm, localMessage);
    try {
      // Upload file
      const uploadedPath = await uploadChatMedia({
        fileUri: item.file.uri,
        fileName: item.file.name,
        fileType: msg.mediaType,
        mediaType: item.file.type.startsWith("image")
          ? "images"
          : item.file.type.startsWith("video")
          ? "videos"
          : item.file.type.startsWith("voice")
          ? "audios"
          : "documents",
        type: isGroup ? "group" : "single",
        roomId: roomId,
        userId: user?._id,
      });

      if (!uploadedPath) throw new Error("Upload failed");
      Logger.log("uploadedPath", uploadedPath);
      const encryptedMessage = encrypt(uploadedPath, chatKey);

      const finalMessage = {
        ...item,
        message: encrypt(item.file.uri, chatKey),
        uploadStatus: "done",
        isDownloaded: true,
        seen_details,
      };
      upsertMessage(realm, finalMessage);
      const SocketMessage = {
        ...item,
        chatkeyId: contact.roomDetails?.chat_encryptedId,
        sender_phoneNumber: isGroup
          ? ""
          : user?.countryCode + user?.phoneNumber || "",
        message: encryptedMessage,
        uploadStatus: "done",
        isDownloaded: false,
        isForwarded: true,
        seen_details: seen_details.map((item) => {
          return { ...item, status: "un_delivered" };
        }),
      };
      Logger.log("SocketMessage", SocketMessage);
      if (isConnected) {
        // Set up ACK timeout
        const ackTimeout = setTimeout(() => {
          // If no ACK received within 10 seconds, message stays in pending status
          Logger.log("No ACK received for media message:", item.localId);
          // Message will be automatically detected and resent when app restarts
        }, 10000); // 10 second timeout

        // Emit via socket
        socketRef.current?.emit(
          "send_messages",
          {
            ...SocketMessage,
          },
          (ack: any) => {
            Logger.log("ack", ack);
            // Clear timeout since we got ACK
            clearTimeout(ackTimeout);

            // Update message status from pending to un_delivered
            try {
              const message = realm.objectForPrimaryKey(
                "Message",
                item.localId
              );
              if (message) {
                realm.write(() => {
                  // Update seen_details status from pending to un_delivered
                  const seenDetails = message.seen_details as any[];
                  const updatedSeenDetails = seenDetails.map((detail: any) => ({
                    ...detail,
                    status:
                      detail.status === "pending"
                        ? "un_delivered"
                        : detail.status,
                    ack_status: true,
                  }));
                  message.seen_details = updatedSeenDetails as any;
                });
              }
            } catch (error) {
              Logger.log(
                "Error updating media message status after ACK:",
                error
              );
            }
          }
        );
      } else {
      }

      const updateMessage = {
        ...finalMessage,
        lastMessageTime: serverTime,
        unRead_count: 0,
        sender_phoneNumber: isGroup ? "" : msg?.sender_phoneNumber || "",
        senderName: user?.name || "",
        actionName: "",
      };
      updateChatRoomMessage(realm, roomId, {
        ...updateMessage,
      });
      // // Update in UI (replace temp)
      Logger.log("itemmmmmmmm", item);
    } catch (err) {
      Logger.log("Upload error", err);
      // Optional: mark as failed
    }

    // Continue next
    processQueue(
      msg,
      isGroup,
      participantList,
      contact,
      chatKey,
      roomId,
      serverTime
    );
  };

  const _renderItem = (item: any) => {
    const { message_details, groupName, isGroup, groupImage } =
      item?.item?.roomDetails || {};
    const { messageType, unRead_count, senderId, actionName, senderName } =
      message_details || {};

    const image = isGroup
      ? item?.item?.roomDetails?.image
      : item?.item?.roomDetails?.participant_list[0]?.participant_details
          ?.image;
    const { name } =
      item?.item?.roomDetails?.participant_list[0]?.participant_details || {};
    const isSelected = selectedContacts.some((c) => c._id === item?.item?._id);

    return (
      <View style={{ flexDirection: "row", alignItems: "center" }}>
        <ChatListCard
          name={name}
          senderPhone={
            item?.item?.roomDetails?.participant_list[0]?.participant_details
              ?.phoneNumber
          }
          senderName={senderName}
          actionName={actionName}
          groupImage={groupImage}
          lastMessage={""}
          isForwarded={true}
          imageUrl={image}
          senderId={senderId}
          time={0}
          messageType={messageType}
          unreadCount={unRead_count}
          groupName={groupName}
          isGroup={isGroup}
          onPress={() => {
            _toggleSelectContact(item);
          }}
        />
        <TouchableOpacity
          style={{ position: "absolute", right: 20 }}
          onPress={() => {
            _toggleSelectContact(item);
          }}
        >
          {isSelected ? (
            <SelectContact width={24} height={24} />
          ) : (
            <AppView
              style={{
                width: 24,
                height: 24,
                borderRadius: 100,
                borderWidth: 0.5,
                borderColor: "grey",
              }}
            />
          )}
        </TouchableOpacity>
      </View>
    );
  };
  const _renderContactItem = ({ item }: any) => {
    const isSelected = selectedOtherContacts.some((c) => c._id === item?._id);

    return (
      item?.name && (
        <TouchableOpacity
          onPress={() => _toggleSelectOtherContact(item)}
          style={styles.contactItem}
        >
          {item?.thumbnailPath ? (
            <AppIcon
              source={{ uri: item?.thumbnailPath }}
              iconstyle={{
                width: 46,
                height: 46,
                borderRadius: 100,
                marginRight: 10,
              }}
            />
          ) : (
            <AppView style={styles.circle}>
              <ContactIcon />
            </AppView>
          )}

          <AppText style={{ ...apptheme.h18, color: theme.primaryBlack }}>
            {item.name}
          </AppText>
          <TouchableOpacity
            style={{ position: "absolute", right: 20 }}
            onPress={() => {
              _toggleSelectOtherContact(item);
            }}
          >
            {isSelected ? (
              <SelectContact width={24} height={24} />
            ) : (
              <AppView
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 100,
                  borderWidth: 0.5,
                  borderColor: "grey",
                }}
              />
            )}
          </TouchableOpacity>
        </TouchableOpacity>
      )
    );
  };
  Logger.log("chatRooms", chatRooms);
  return (
    <AppSafeArea style={{ flex: 1, backgroundColor: theme.white }}>
      <AuthHeader title={"Forward to"} children={<></>} />
      <AppView>
        <AppList
          data={Array.from(chatRooms)}
          contentContainerStyle={{
            marginHorizontal: 20,
            paddingTop: 10,
          }}
          renderItem={_renderItem}
        />
      </AppView>

      <AppText style={{ marginHorizontal: 20, marginTop: 20 }}>
        {"Other contacts"}
      </AppText>
      <AppList
        data={contacts}
        contentContainerStyle={{
          marginHorizontal: 20,
        }}
        renderItem={_renderContactItem}
      />
      {selectedContacts.length > 0 || selectedOtherContacts.length > 0 ? (
        <AppButton
          onPress={() => _send()}
          style={{ marginBottom: 30 }}
          text={"Send"}
        />
      ) : null}
    </AppSafeArea>
  );
};

export default ForwardMessage;

const styles = StyleSheet.create({
  contactItem: {
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: "#E8E6F1",
    flexDirection: "row",
    alignItems: "center",
  },
  circle: {
    width: 46,
    height: 46,
    borderRadius: 100,
    marginRight: 10,
    backgroundColor: "#FFE9DE",
    alignItems: "center",
    justifyContent: "center",
  },
});
