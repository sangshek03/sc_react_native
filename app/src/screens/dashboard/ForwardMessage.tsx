import { StyleSheet, Text, View } from "react-native";
import React, { useContext, useEffect, useRef, useState } from "react";
import {
  AppButton,
  AppList,
  AppSafeArea,
  AuthHeader,
} from "../../../res/components/commonComponents";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import { isAndroid, Logger } from "../../../res/Helper";
import useStore from "../../zustand/store";
import ChatListCard from "../../../res/components/ChatListCard";
import { RouteNames } from "../../../res/navigation/routenames";
import SelectContact from "../../../res/assets/svg/selectcontact.svg";
import { getSocket, initSocket } from "../../utils/socket";
import { SOCKET_URL, UTC_NOW } from "../../../res/Network/URL";
import { saveData } from "../../utils/storage";
import { Socket } from "socket.io-client";
import NetworkManager from "../../../res/Network/NetworkManager";
import { upsertMessage } from "../../realm/saveToRealm";
import { useRealm } from "@realm/react";
import { updateChatRoomMessage } from "../../realm/chatRoomUtils";
import { encrypt, MasterDecrypt } from "../../utils/Utility";
import useNetworkStatus from "../../../res/hooks/useNetworkStatus";
import { useChatUpload } from "../../../res/hooks/useChatUpload";

const ForwardMessage = ({ navigation, route }: any) => {
  Logger.log("route", route);
  const selectedMessages = route?.params?.selectedMessage;
  const theme = useContext(ThemeContext);
  const { allchat, user } = useStore();
  const socketRef = useRef<Socket | null>(null);
  const [selectedContacts, setSelectedContacts] = useState<any[]>([]);
  const realm = useRealm();
  const isConnected = useNetworkStatus();
  const { uploadChatMedia, uploadedUrl, upload_Url } = useChatUpload();

  Logger.log(allchat);

  useEffect(() => {
    _socketConnect();
  }, []);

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

  const _send = async () => {
    selectedContacts.forEach((ele: any) => {
      const data = {
        roomId: ele?._id,
        roomType: ele?.isGroup ? "group" : "one-to-one",
      };
      saveData("localRoomData", data);
      socketRef.current?.emit("join_room", data);
    });

    _sendForwardMessages();
  };

  const generateLocalId = () =>
    `${Date.now()}-${Math.floor(Math.random() * 100000)}`;

  const _sendForwardMessages = async () => {
    // get server UTC once before loop
    const res = await NetworkManager?.networkManagerInstance?.get(
      UTC_NOW,
      undefined,
      false
    );
    const serverTime = res?.utc;

    for (const contact of selectedContacts) {
      const targetChatKey = MasterDecrypt(
        contact?.roomDetails?.chat_encryptedId
      );

      const roomId = contact._id;
      const isGroup = contact.roomDetails?.isGroup;
      const groupName = contact.roomDetails?.groupName;
      const participantList = contact.roomDetails?.participant_list || [];

      for (const msg of selectedMessages) {
        if (msg.messageType === "text") {
          // 🔹 Forward TEXT messages (your existing logic)
          const encryptedForRecipient = encrypt(msg.plainText, targetChatKey);

          let seen_details: any[] = [];
          if (isGroup) {
            seen_details = participantList.map((p: any) => ({
              participantId: p?.participant_details?._id,
              status: "pending",
              ack_status: false,
            }));
          } else {
            seen_details = [
              {
                participantId: String(
                  contact?.roomDetails?.participant_list[0]?._id
                ),
                status: "pending",
                ack_status: false,
              },
            ];
          }

          const localId = generateLocalId();

          const newMessage: any = {
            localId,
            roomId,
            sender_name: user?.name || "",
            roomName: isGroup ? groupName : user?.name || "",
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
              lastMessageTime: Math.floor(Date.now() / 1000),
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
            contact?.roomDetails?.participant_list[0]?._id
          );
        }
      }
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
    _id: string
  ) => {
    addToChatAndQueue([
      {
        uri: msg.plainText,
        name: msg.media_name,
        type: msg.messageType,
        roomId,
        targetChatKey,
        serverTime,
        isGroup,
        participantList,
        _id,
      },
    ]);
  };
  // Queue to track pending uploads
  let uploadQueue: any[] = [];
  let isUploading = false;
  const addToChatAndQueue = (
    files: {
      uri: string;
      name: string;
      type: string;
      roomId: string;
      targetChatKey: any;
      serverTime: number;
      isGroup: boolean;
      participantList: [];
      _id: string;
    }[]
  ) => {
    const newMessages = files.map((file) => {
      const tempId = Date.now().toString() + Math.random();
      const encryptedForRecipient = encrypt(file.uri, file?.targetChatKey);
      return {
        localId: tempId,
        roomId: file?.roomId,
        message: encryptedForRecipient, // local path
        media_name: file.name,
        messageType: file.type.startsWith("image")
          ? "image"
          : file.type.startsWith("video")
          ? "video"
          : file.type.startsWith("audio")
          ? "voice"
          : "doc",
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
        files[0]?.isGroup,
        files[0]?.participantList,
        files[0]?._id,
        files[0]?.targetChatKey,
        files[0]?.roomId,
        files[0]?.serverTime
      );
  };

  const processQueue = async (
    isGroup: boolean,
    participantList: [],
    _id: string,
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
        participantId: p?.participant_details?._id,
        status: "pending", // Always start with pending, will be updated on ACK
        ack_status: false,
      }));
    } else {
      // one-to-one case
      seen_details = [
        {
          participantId: _id,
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
        fileType: item.file.type,
        mediaType: item.file.type.startsWith("image")
          ? "images"
          : item.file.type.startsWith("video")
          ? "videos"
          : item.file.type.startsWith("audio")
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
        chatkeyId: route?.params?.chat_encryptedId,
        message: encryptedMessage,
        uploadStatus: "done",
        isDownloaded: false,
        isForwarded: true,
        seen_details: seen_details.map((item) => {
          return { ...item, status: "un_delivered" };
        }),
      };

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
    processQueue(isGroup, participantList, _id, chatKey, roomId, serverTime);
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
        {isSelected && (
          <View style={{ position: "absolute", right: 20 }}>
            <SelectContact width={24} height={24} />
          </View>
        )}
      </View>
    );
  };

  return (
    <AppSafeArea style={{ flex: 1, backgroundColor: theme.white }}>
      <AuthHeader title={"Forward to"} children={<></>} />
      <AppList
        data={allchat}
        contentContainerStyle={{
          marginHorizontal: 20,
          paddingTop: 10,
        }}
        renderItem={_renderItem}
      />
      {selectedContacts.length > 0 && (
        <AppButton
          onPress={() => _send()}
          style={{ marginBottom: 30 }}
          text={"Send"}
        />
      )}
    </AppSafeArea>
  );
};

export default ForwardMessage;

const styles = StyleSheet.create({});
