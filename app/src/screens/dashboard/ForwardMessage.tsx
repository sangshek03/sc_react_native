import {
  Alert,
  AppState,
  Linking,
  PermissionsAndroid,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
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
  phoneWidth,
  splitNumber,
} from "../../../res/Helper";
import useStore from "../../zustand/store";
import ChatListCard from "../../../res/components/ChatListCard";
import { RouteNames } from "../../../res/navigation/routenames";
import SelectContact from "../../../res/assets/svg/selectcontact.svg";
import { getSocket, initSocket } from "../../utils/socket";
import {
  ASSET_URL,
  CREATE_ROOM,
  SOCKET_URL,
  UTC_NOW,
} from "../../../res/Network/URL";
import { saveData } from "../../utils/storage";
import { Socket } from "socket.io-client";
import NetworkManager from "../../../res/Network/NetworkManager";
import { upsertMessage } from "../../realm/saveToRealm";
import { useQuery, useRealm } from "@realm/react";
import { updateChatRoomMessage } from "../../realm/chatRoomUtils";
import Utility, { encrypt, MasterDecrypt } from "../../utils/Utility";
import useNetworkStatus from "../../../res/hooks/useNetworkStatus";
import { useChatUpload } from "../../../res/hooks/useChatUpload";
import { ChatRoom } from "../../realm/realmSchema";
import { CONTACT_LIST } from "../../../res/Network/URL";
import Contacts from "react-native-contacts";
import { apptheme } from "../../../res/Theme/theme";
import ContactIcon from "../../../res/assets/svg/contactpic.svg";
import { useChatRooms } from "../../hooks/useChatRooms";
import { duration } from "moment";
import HomerSearchBar from "../../../res/components/HomerSearchBar";
import { useFocusEffect } from "@react-navigation/native";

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
  const { allchat, user, setHasContactsPermission } = useStore();
  const socketRef = useRef<Socket | null>(null);
  const [selectedContacts, setSelectedContacts] = useState<any[]>([]);
  const [selectedOtherContacts, setSelectedOtherContacts] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const appState = useRef(AppState.currentState);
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

  useEffect(() => {
    const handleAppStateChange = (nextAppState: any) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === "active"
      ) {
        // App has come to the foreground, check if permission was granted
        _checkPermissionAndUpdate();
      }
      appState.current = nextAppState;
    };

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange
    );
    return () => subscription?.remove();
  }, []);

  // Refresh contacts when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      _checkPermissionAndUpdate();
    }, [])
  );

  const _checkPermissionAndUpdate = async () => {
    if (isAndroid) {
      try {
        const granted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.READ_CONTACTS
        );
        if (granted) {
          setHasContactsPermission(true);
          saveData("hasContactsPermission", JSON.stringify(true));
          Logger.log("Permission granted, refreshing contacts...");
          _getContactList();
        } else {
          setHasContactsPermission(false);
          saveData("hasContactsPermission", JSON.stringify(false));
          Logger.log("Permission still not granted");
        }
      } catch (error) {
        Logger.log("Error checking permission:", error);
      }
    } else {
      // For iOS, just refresh the contact list
      _getContactList();
    }
  };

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
        PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_CONTACTS)
          .then((ress) => {
            if (ress === PermissionsAndroid.RESULTS.GRANTED) {
              setHasContactsPermission(true);
              saveData("hasContactsPermission", JSON.stringify(true));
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
                                (p: any) =>
                                  p.participant_details._id === contact._id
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
                setHasContactsPermission(false);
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
                                (p: any) =>
                                  p.participant_details._id === contact._id
                              )
                        )
                    );

                    Logger.log("filteredRooms", filteredRooms);
                    setContacts(filteredRooms);
                  })
                  .catch((e) => console.log(e));
              }
            } else {
              setHasContactsPermission(false);
              Alert.alert(
                "Permission Needed",
                "Please enable contacts permission in Settings to continue.",
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Open Settings",
                    onPress: () => Linking.openSettings(),
                  },
                ]
              );
            }
          })
          .catch((e) => console.log(e));
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  const _socketConnect = async () => {
    const socket = await getSocket(); //initSocket(`${SOCKET_URL}?userId=${userId}`);
    Logger.log("sssss", socket);
    if (socket == null || socket?.connected == false) {
      const socket = await initSocket(`${SOCKET_URL}?userId=${user._id}`);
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

  // Use useMemo to create filtered data that only updates when searchQuery changes
  const filteredChatRooms = useMemo(() => {
    if (!searchQuery.trim()) {
      return Array.from(chatRooms);
    }

    const lowerQuery = searchQuery.toLowerCase();
    return Array.from(chatRooms).filter((room: any) => {
      const { groupName, isGroup } = room?.roomDetails || {};
      const participantName =
        room?.roomDetails?.participant_list?.[0]?.participant_details?.name ||
        "";
      const participantPhoneNumber =
        room?.roomDetails?.participant_list?.[0]?.participant_details
          ?.phoneNumber || "";
      const searchName = isGroup ? groupName : participantName;
      const searchPhoneNumber = isGroup ? "" : participantPhoneNumber;

      return (
        searchName?.toLowerCase().includes(lowerQuery) ||
        searchPhoneNumber?.toLowerCase().includes(lowerQuery)
      );
    });
  }, [chatRooms, searchQuery]);

  const filteredContacts = useMemo(() => {
    if (!searchQuery.trim()) {
      return contacts;
    }

    const lowerQuery = searchQuery.toLowerCase();
    return contacts.filter((contact: any) => {
      const contactName = contact?.name || "";
      const sirenName = contact?.sirenName || "";
      const fullPhoneNumber = `${contact?.countryCode || ""}${
        contact?.number || ""
      }`;

      return (
        contactName.toLowerCase().includes(lowerQuery) ||
        sirenName.toLowerCase().includes(lowerQuery) ||
        fullPhoneNumber.toLowerCase().includes(lowerQuery)
      );
    });
  }, [contacts, searchQuery]);

  const _handleSearch = (query: string) => {
    setSearchQuery(query);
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
        false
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
    // Navigate back after sending
    Utility.sharedInstance.HOC.showHideProgressBar(true);
    // get server UTC once before loop
    const res = await NetworkManager?.networkManagerInstance?.get(
      UTC_NOW,
      undefined,
      false
    );
    const serverTime = res?.utc;
    Logger.log("UTC_NOW", serverTime);
    navigation.goBack();
    try {
      // Process each contact sequentially to avoid race conditions with async uploads
      for (const contact of merge) {
        Logger.log("contact loop", contact);
        const targetChatKey = MasterDecrypt(
          contact?.roomDetails?.chat_encryptedId
        );
        Logger.log("targetChatKey", targetChatKey);
        const roomId = contact?.roomDetails?._id;
        const isGroup = contact?.roomDetails?.isGroup || false;
        const groupName = contact?.roomDetails?.groupName || "";
        const participantList = contact?.roomDetails?.participant_list || [
          contact,
        ];
        Logger.log("participantList", participantList);
        Logger.log("isGroup", isGroup);

        // Process each message for this contact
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
              sender_phoneNumber: msg?.sender_phoneNumber,
              receiverPhoneNumber: msg?.sender_phoneNumber,
              senderId: user?._id,
              message: encryptedForRecipient,
              messageType: "text",
              send_timeStamp: serverTime,
              seen_details,
              isForwarded: true,
              isDownloaded: true,
            };

            const socketMessage: any = {
              chatkeyId: contact.roomDetails?.chat_encryptedId,
              localId,
              roomId,
              sender_name: user?.name || "",
              isForwarded: true,
              isDownloaded: true,
              media_duration: "",
              sender_phoneNumber: isGroup
                ? user?.countryCode + user?.phoneNumber || ""
                : msg?.sender_phoneNumber || "",
              receiverPhoneNumber: user?.countryCode + user?.phoneNumber || "",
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
                  ? user?.countryCode + user?.phoneNumber || ""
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
            // 🔹 Forward MEDIA messages (re-upload flow) - await to ensure completion before next contact
            await forwardMediaAndWait(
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
    } finally {
      Utility.sharedInstance.HOC.showHideProgressBar(false);
    }
  };
  const forwardMediaAndWait = async (
    msg: any,
    roomId: string,
    targetChatKey: any,
    isGroup: boolean,
    participantList: [],
    serverTime: number,
    contact: any
  ) => {
    return new Promise<void>((resolve) => {
      // Process this single media upload immediately and wait for completion
      processMediaUpload(
        msg,
        roomId,
        targetChatKey,
        isGroup,
        participantList,
        serverTime,
        contact,
        resolve // Pass resolve callback to call when upload is complete
      );
    });
  };

  // const forwardMedia = async (
  //   msg: any,
  //   roomId: string,
  //   targetChatKey: any,
  //   isGroup: boolean,
  //   participantList: [],
  //   serverTime: number,
  //   contact: any
  // ) => {
  //   await addToChatAndQueue([
  //     {
  //       msg: msg,
  //       uri: msg.plainText,
  //       name: msg.media_name,
  //       type: msg.messageType,
  //       roomId,
  //       targetChatKey,
  //       serverTime,
  //       isGroup,
  //       participantList,
  //       contact,
  //     },
  //   ]);
  // };

  const processMediaUpload = async (
    msg: any,
    roomId: string,
    targetChatKey: any,
    isGroup: boolean,
    participantList: [],
    serverTime: number,
    contact: any,
    onComplete: () => void
  ) => {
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

    const tempId = Date.now().toString() + Math.random();
    const encryptedForRecipient = encrypt(msg.plainText, targetChatKey);

    const localMessage = {
      localId: tempId,
      sender_phoneNumber: isGroup
        ? user?.countryCode + user?.phoneNumber || ""
        : msg?.sender_phoneNumber || "",
      receiverPhoneNumber: isGroup
        ? user?.countryCode + user?.phoneNumber || ""
        : msg?.sender_phoneNumber || "",
      roomId: roomId,
      mediaType: msg?.mediaType,
      message: encryptedForRecipient, // local path
      media_name: msg.media_name,
      messageType: msg?.messageType,
      senderId: user?._id,
      sender_name: user?.name,
      roomName: "",
      media_duration: msg?.media_duration ?? "",
      send_timeStamp: serverTime,
      uploadStatus: "uploading", // show loader,
      isDownloaded: true,
      isForwarded: true,
      seen_details,
    };

    upsertMessage(realm, localMessage);

    try {
      // Upload file
      const uploadedPath = await uploadChatMedia({
        fileUri: msg?.plainText,
        fileName: msg?.media_name ?? msg?.plainText.split("/").pop(),
        fileType: msg.mediaType,
        mediaType: msg.messageType.startsWith("image")
          ? "images"
          : msg.messageType.startsWith("video")
          ? "videos"
          : msg.messageType.startsWith("voice")
          ? "audios"
          : "documents",
        type: isGroup ? "group" : "single",
        roomId: roomId,
        userId: user?._id,
      });

      if (!uploadedPath) throw new Error("Upload failed");
      Logger.log("uploadedPath", uploadedPath);

      // Use the correct targetChatKey for this specific contact
      const encryptedMessage = encrypt(uploadedPath, targetChatKey);
      Logger.log(
        "Processing media for contact:",
        contact?.roomDetails?.chat_encryptedId
      );

      const finalMessage = {
        ...localMessage,
        message: encrypt(msg.plainText, targetChatKey), // Use targetChatKey for local path too
        uploadStatus: "done",
        isDownloaded: true,
        seen_details,
      };

      realm.write(() => {
        const message = realm.objectForPrimaryKey("Message", tempId);
        if (message) {
          message.uploadStatus = "done";
          message.isDownloaded = true;
          message.seen_details = seen_details;
        }
      });

      const SocketMessage = {
        ...localMessage,
        chatkeyId: contact.roomDetails?.chat_encryptedId,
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
          Logger.log("No ACK received for media message:", tempId);
          // Message will be automatically detected and resent when app restarts
          onComplete(); // Complete even if no ACK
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
              const message = realm.objectForPrimaryKey("Message", tempId);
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

            // Complete the upload
            onComplete();
          }
        );
      } else {
        // Complete immediately if not connected
        onComplete();
      }

      const updateMessage = {
        ...finalMessage,
        lastMessageTime: serverTime,
        unRead_count: 0,
        sender_phoneNumber: msg?.sender_phoneNumber || "",
        senderName: user?.name || "",
        actionName: "",
      };
      updateChatRoomMessage(realm, roomId, {
        ...updateMessage,
      });
    } catch (err) {
      Logger.log("Upload error", err);
      // Complete even on error
      onComplete();
    }
  };

  // Queue to track pending uploads
  let uploadQueue: any[] = [];
  let isUploading = false;
  const addToChatAndQueue = async (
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
        sender_phoneNumber: file?.msg?.sender_phoneNumber || "",
        receiverPhoneNumber: file?.msg?.receiverPhoneNumber || "",
        roomId: file?.roomId,
        duration: file?.msg?.duration ?? "",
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

    // Add to upload queue with complete file information including targetChatKey
    uploadQueue.push(
      ...newMessages.map((m: any, i: number) => ({ ...m, file: files[i] }))
    );

    // Start uploader if not running
    if (!isUploading) processQueue();
  };

  const processQueue = async () => {
    if (uploadQueue.length === 0) {
      isUploading = false;
      return;
    }
    isUploading = true;

    const item = uploadQueue.shift();

    // Extract the file information that contains the correct targetChatKey and contact details
    const { file } = item;
    const {
      msg,
      isGroup,
      participantList,
      contact,
      targetChatKey,
      roomId,
      serverTime,
    } = file;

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

    const localMessage = {
      ...item,
      uploadStatus: "uploading",
      isDownloaded: true,
      seen_details,
    };
    upsertMessage(realm, localMessage);

    try {
      // Upload file
      const uploadedPath = await uploadChatMedia({
        fileUri: msg?.plainText,
        fileName: msg?.media_name,
        fileType: msg.mediaType,
        mediaType: file.type.startsWith("image")
          ? "images"
          : file.type.startsWith("video")
          ? "videos"
          : file.type.startsWith("voice")
          ? "audios"
          : "documents",
        type: isGroup ? "group" : "single",
        roomId: roomId,
        userId: user?._id,
      });

      if (!uploadedPath) throw new Error("Upload failed");
      Logger.log("uploadedPath", uploadedPath);

      // Use the correct targetChatKey for this specific contact
      const encryptedMessage = encrypt(uploadedPath, targetChatKey);
      Logger.log("encryptedMessage", encryptedMessage, targetChatKey);
      Logger.log("itemmmm", item);

      const finalMessage = {
        ...item,
        message: encrypt(file.uri, targetChatKey), // Use targetChatKey for local path too
        uploadStatus: "done",
        isDownloaded: true,
        seen_details,
      };

      realm.write(() => {
        const message = realm.objectForPrimaryKey("Message", item?.localId);
        if (message) {
          message.uploadStatus = "done";
          message.isDownloaded = true;
          message.seen_details = seen_details;
        }
      });

      const SocketMessage = {
        ...item,
        chatkeyId: contact.roomDetails?.chat_encryptedId,
        sender_phoneNumber: user?.countryCode + user?.phoneNumber || "",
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
      }

      const updateMessage = {
        ...finalMessage,
        lastMessageTime: serverTime,
        unRead_count: 0,
        sender_phoneNumber: msg?.sender_phoneNumber || "",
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

    // Continue processing the next item in queue
    processQueue();
  };

  const _renderItem = (item: any) => {
    const { groupName, isGroup } = item?.item?.roomDetails || {};

    const image = isGroup
      ? item?.item?.roomDetails?.image
      : item?.item?.roomDetails?.participant_list[0]?.participant_details
          ?.image;
    const isBlocked = item?.item?.roomDetails?.participant_list[0]?.isBlocked;
    const { name } =
      item?.item?.roomDetails?.participant_list[0]?.participant_details || {};
    const isSelected = selectedContacts.some((c) => c._id === item?.item?._id);

    return isBlocked ? null : (
      <TouchableOpacity
        onPress={() => {
          _toggleSelectContact(item);
        }}
        style={styles.contactItem}
      >
        {image ? (
          <AppIcon
            source={{
              uri: `${ASSET_URL}${image}`,
            }}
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

        <AppText
          numberOfLines={1}
          style={{
            ...apptheme.h18,
            maxWidth: phoneWidth - 140,
            color: theme.primaryBlack,
          }}
        >
          {isGroup ? groupName : name}
        </AppText>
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
      </TouchableOpacity>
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

  const debouncedSearch = useRef(
    Utility.debounce((text: string) => {
      _handleSearch(text);
    }, 350)
  ).current;

  return (
    <AppSafeArea style={{ flex: 1, backgroundColor: theme.white }}>
      <AuthHeader title={"Forward to"} children={<></>} />
      <HomerSearchBar
        //value={searchQuery}
        onChangeText={(text: string) => {
          Logger.log("text", text);
          debouncedSearch(text);
        }}
      />
      <ScrollView>
        <AppView>
          <AppList
            data={filteredChatRooms}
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
          data={filteredContacts}
          contentContainerStyle={{
            marginHorizontal: 20,
          }}
          renderItem={_renderContactItem}
        />
      </ScrollView>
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
