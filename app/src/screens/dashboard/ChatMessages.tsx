import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Socket } from "socket.io-client";
import {
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Image,
  Alert,
  ImageBackground,
  FlatList,
} from "react-native";
import {
  AppList,
  AppSafeArea,
  AppText,
  AppView,
  AppIcon,
  ImagePickerBottomSheet,
  AppImage,
  AppFastImage,
} from "../../../res/components/commonComponents";
import RenderMessages from "../../../res/components/RenderMessages";
import ChatHeader from "../../../res/components/ChatHeader";
import { apptheme } from "../../../res/Theme/theme";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { useHeaderHeight } from "@react-navigation/elements";
import {
  attatchmentIcon,
  downlaodIcon,
  homeBG,
} from "../../../res/assets/Assets";
import Utility, {
  decrypt,
  decryptChatKey,
  decryptMessageWithChatKey,
  deriveAesKey,
  encrypt,
  encryptChatMessage,
  encryptMessageWithChatKey,
  MasterDecrypt,
} from "../../utils/Utility";
import {
  isAndroid,
  isIOS,
  Logger,
  phoeHeight,
  phoneWidth,
} from "../../../res/Helper";
import Paperclip from "../../../res/assets/svg/paperclip.svg";
import Camera from "../../../res/assets/svg/chatcamera.svg";
import Send from "../../../res/assets/svg/send.svg";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import SingleTick from "../../../res/assets/svg/singletick.svg";
import DoubleTick from "../../../res/assets/svg/doubletick.svg";
import { DocumentPickerResponse } from "@react-native-documents/picker";
import ChatTextInput from "../../../res/components/ChatTextInput";
import { disconnectSocket, initSocket } from "../../utils/socket";
import {
  ASSET_URL,
  CHAT_MESSAGES,
  CREATE_ROOM,
  ROOM_DETAILS,
  SOCKET_URL,
} from "../../../res/Network/URL";
import NetworkManager from "../../../res/Network/NetworkManager";
import useStore from "../../zustand/store";
import { useChatUpload } from "../../../res/hooks/useChatUpload";
import useNetworkStatus from "../../../res/hooks/useNetworkStatus";
import { useFocusEffect } from "@react-navigation/native";
import Preview from "../../../res/components/Preview";

let messagesList: any[] = [];

interface Message {
  senderId: string;
  message: string;
  messageType: string;
  send_timeStamp: number;
  senderDetails?: any;
  createdAt?: string;
  isSendByUser?: boolean;
  localId?: string;
}

type ChatListItem =
  | { type: "message"; message: Message }
  | { type: "date"; _id: string }; // or label: string

const dummyMessages: Message[] = [
  // {
  //   senderId: "688a1a41bd7ae062f8eefa08",
  //   message:
  //     "https://astro-dev01.s3.ap-south-1.amazonaws.com/images/ASTRO_userMDWRCILV41/profle-image/image-7c688b8a-87fc-4a5e-925a-85d3be8fb3f47237375301524278030.jpg",
  //   messageType: "image",
  //   send_timeStamp: Date.now(),
  // },
];

const ChatMessages = ({ route, navigation }: any) => {
  Logger.log("route", route?.params);
  const { name, image, onlineStatus, groupName } =
    route?.params?.participantDetails;
  const roomId = route?.params?.roomId;
  const [chatKey, setChatKey] = useState<any>();
  const headerHeight = useHeaderHeight();
  const theme = useContext(ThemeContext);
  const { user } = useStore();
  const [messages, setMessages] = useState<ChatListItem[]>([]);
  const { uploadChatMedia, uploadedUrl, upload_Url } = useChatUpload();
  const flatListRef = useRef<FlatList>(null);
  const socketRef = useRef<Socket | null>(null);
  const [isSocketConnected, setIsSocketConnected] = useState(false);
  const isConnected = useNetworkStatus();
  const pendingMessagesRef = useRef<ChatListItem[]>([]);
  const messagesRef = useRef<ChatListItem[]>([]);
  const [isActionPerformed, setIsActionPerformed] = useState(false);
  const [actionPerformedData, setActionPerformedData] = useState<any>();
  const [previewVisible, setPreviewVisible] = React.useState(false);
  const [previewImage, setPreviewImage] = React.useState<string | null>(null);
  const [fileType, setFileType] = React.useState<string | null>(null);
  const [fileName, setFileName] = React.useState<string | null>(null);
  const [groupDetails, setGroupDetails] = useState<any>();
  useEffect(() => {
    if (isConnected && pendingMessagesRef.current.length > 0) {
      setIsSocketConnected(false);
      _socketConnect();
      pendingMessagesRef.current.forEach((msg) => {
        if (msg.type === "message" && msg.message.localId) {
          updateMessageStatus(msg, msg.message.localId, "sent");
        }
      });
      pendingMessagesRef.current = [];
    }
  }, [isConnected]);

  const updateMessageStatus = (
    localMessage: ChatListItem,
    localId: string,
    status: string
  ) => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.type === "message" && msg.message.localId === localId
          ? { ...msg, message: { ...msg.message, read_status: status } }
          : msg
      )
    );
    socketRef.current?.emit("send_messages", localMessage);
  };

  useFocusEffect(
    React.useCallback(() => {
      _getGroupDetails(roomId);
      _getMessages();
    }, [])
  );

  useEffect(() => {
    messagesList = [];
    _socketConnect();
    _getChatKey(route?.params?.chat_encryptedId);

    return () => {
      const LeaveRoom = {
        roomId: roomId,
        roomType: route?.params?.isGroup ? "group" : "one-to-one",
      };
      socketRef.current?.emit("leaveRoom", LeaveRoom);
      disconnectSocket();
    };
  }, []);
  const handleReceiveMessage = (data: any) => {
    const seen_data = {
      roomId: data?.roomId,
      messageId: data?.uniqueId,
      send_timeStamp: data?.send_timeStamp,
    };
    socketRef.current?.emit("messageSeen", seen_data);
    console.log("receive_messages", data);
    setMessages((prev) => [...prev, { type: "message", message: data }]);
    // const msg = messagesList.find((m) => m.message.localId === data?.localId);
    // Logger.log("msg", msg);
    // console.log("Before update →", messagesRef.current);
    // updateMessages(data?.localId, "seen", data);
    // console.log("After update →", messagesRef.current);
    // addMessage({ type: "message", message: data });

    // //setMessages((prev) => [...prev, { type: "message", message: data }]);
    _scrollToBottom();
  };
  const _socketConnect = () => {
    const socket = initSocket(`${SOCKET_URL}?userId=${user?._id}`);
    socketRef.current = socket;
    if (!isSocketConnected) {
      socket.on("connect", () => {
        Logger.log("Socket connected!");
        setIsSocketConnected(true);
      });
    }
    const data = {
      roomId: roomId,
      roomType: route?.params?.isGroup ? "group" : "one-to-one",
    };
    socket.emit("join_room", data);
    socket.on("connect_error", (err) => {
      Logger.log("❌ Connection error:", err.message);
      disconnectSocket();
    });
    socket.on("error", (err) => {
      Logger.log("⚠️ Socket error from server:", err);
    });

    socketRef.current?.on("receive_messages", handleReceiveMessage);
    socketRef.current?.on("user_notification", (data) => {
      Logger.log("user_notification", data);
      setIsActionPerformed(true);
      setActionPerformedData(data);
      if (data.messageType == "removed" && data.actionId == user?._id) {
        Utility.sharedInstance.showToast("You have been removed by admin");
        navigation.goBack();
      } else {
        _getMessages();
      }
    });
  };

  const _getGroupDetails = async (roomId: string) => {
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        `${ROOM_DETAILS}/${roomId}`,
        undefined,
        false
      );
      Logger.log("group details response", res);
      if (res != undefined) {
        setGroupDetails(res?.data);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };
  const addMessage = (newMessage: ChatListItem) => {
    const updated = [...messagesRef.current, newMessage];
    syncMessages(updated);
  };
  const syncMessages = (newMessages: any[]) => {
    messagesRef.current = newMessages;

    setMessages(newMessages);
  };

  const updateMessages = (localId: string, status: string, data: any) => {
    Logger.log("messageRef", messagesRef?.current);
    const updated = messagesRef.current.map((msg) =>
      msg.type === "message" && msg.message.localId === localId
        ? { ...msg, message: { ...msg.message, read_status: "seen" } }
        : msg
    );
    Logger.log("updated", updated);
    syncMessages(updated);
  };

  const _getChatKey = async (encryptedId: string) => {
    Logger.log("encryptedId", encryptedId);
    try {
      const aesKey = MasterDecrypt(encryptedId);
      Logger.log("aesKey", aesKey);
      setChatKey(aesKey);
    } catch (error) {
      Logger.log("error", error);
    }
  };

  const _getMessages = async () => {
    try {
      const response = await NetworkManager.networkManagerInstance?.get(
        `${CHAT_MESSAGES}/${roomId}`,
        undefined,
        false
      );
      Logger.log("chat messages response", response);
      if (response != undefined) {
        const groupedMessages = response.data;

        const flattened: ChatListItem[] = [];

        groupedMessages.forEach((group: any) => {
          flattened.push({ type: "date", _id: group._id });

          group.messages.forEach((msg: Message) => {
            flattened.push({ type: "message", message: msg });
            messagesList.push({ type: "message", message: msg });
          });
        });
        //messagesRef.current = flattened;

        setMessages(flattened);
        setTimeout(() => {
          flatListRef?.current?.scrollToEnd({ animated: true });
        }, 1000);

        //setMessages(response?.data[0]?.messages);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  // const chatListData: ChatListItem[] = useMemo(() => {
  //   const result: ChatListItem[] = [];
  //   let lastDate = "";

  //   messages?.forEach((msg) => {
  //     const msgDate = new Date(msg.send_timeStamp * 1000).toDateString();
  //     if (msgDate !== lastDate) {
  //       lastDate = msgDate;
  //       result.push({ type: "date", _id: msgDate }); // Or label: msgDate
  //     }
  //     result.push({ type: "message", message: msg });
  //   });

  //   return result;
  // }, [messages]);

  const handleImagePickedVideo = async (
    pickerResult: DocumentPickerResponse[]
  ) => {
    const type = pickerResult?.[0].type?.includes("image") ? "image" : "video";
    Logger.log("pickerResult", pickerResult);
    setPreviewVisible(true);
    setPreviewImage(pickerResult[0].uri);
    setFileType(pickerResult[0].type);
    setFileName(pickerResult[0].name);
  };
  const _handleSend = async () => {
    Utility.sharedInstance.HOC.showHideProgressBar(true);
    setPreviewVisible(false);
    const uploadedPath = await uploadChatMedia({
      fileUri: previewImage || "",
      fileName: fileName || "",
      fileType: fileType || "",
      mediaType: "image",
      type: "single",
      roomId: roomId,
      userId: user?._id,
    });
    Logger.log("uploadedUrl", uploadedPath);
    if (uploadedPath) {
      const encryptedMessage = encrypt(uploadedPath, chatKey);
      const newMessage: any = {
        roomId: roomId,
        message: encryptedMessage || "",
        messageType: "image",
        senderId: user?._id,
        send_timeStamp: Math.floor(Date.now() / 1000),
      };
      Logger.log("send_message", newMessage);
      socketRef.current?.emit("send_messages", newMessage);

      //setMessages((prev) => [newMessage, ...prev]);
      setMessages((prev) => [
        ...prev,
        { type: "message", message: newMessage },
      ]);
      _scrollToBottom();
    }
  };
  const handleImagePicked = async (result: any) => {
    Logger.log("result", result);
    Utility.sharedInstance.HOC.showHideProgressBar(true);
    if (result) {
      setPreviewVisible(true);
      setPreviewImage(result.path);
      setFileType(result.mime);
      setFileName(result.filename);
    }
  };

  const generateLocalId = () =>
    `${Date.now()}-${Math.floor(Math.random() * 100000)}`;

  const sendMessage = (text: string) => {
    if (text.trim()) {
      const encryptedMessage = encrypt(text, chatKey);
      Logger.log("chatKey", chatKey);
      Logger.log("encryptedMessage", encryptedMessage);
      const newMessage: any = {
        roomId: roomId,
        sender_name: name,
        roomName: route?.params?.isGroup ? groupName : name,
        senderId: user?._id,
        message: encryptedMessage,
        messageType: "text", // text,image,video,voice, doc, sticker
        send_timeStamp: Math.floor(Date.now() / 1000), // In seconds
        read_status: isConnected ? "sent" : "pending",
      };

      if (isConnected) {
        newMessage.localId = generateLocalId();
        // messagesList.push({ type: "message", message: newMessage });
        // console.log("Before send → messagesRef", messagesList);
        // addMessage({ type: "message", message: newMessage });
        // console.log("After send → messagesRef", messagesList);

        //syncMessages(messagesRef.current);
        // const updated = [
        //   ...messagesRef.current,
        //   { type: "message", message: newMessage },
        // ];
        // syncMessages(updated);

        //addMessage({ type: "message", message: newMessage });
        //setMessages([...messages, { type: "message", message: newMessage }]);
        setMessages((prev) => [
          ...prev,
          { type: "message", message: newMessage },
        ]);

        socketRef.current?.emit("send_messages", newMessage);
      } else {
        newMessage.localId = generateLocalId();
        setMessages((prev) => [
          ...prev,
          { type: "message", message: newMessage },
        ]);
        pendingMessagesRef.current.push({
          type: "message",
          message: newMessage,
        });
      }

      _scrollToBottom();
    }
  };

  const _scrollToBottom = () => {
    setTimeout(() => {
      flatListRef?.current?.scrollToEnd({ animated: true });
    }, 1000);
  };

  const renderMessage = ({
    item,
  }: {
    item: { type: "message"; message: Message } | { type: "date"; _id: string };
  }) => (
    <RenderMessages
      isGroup={route?.params?.isGroup}
      item={item}
      chatKey={chatKey}
      isConnected={isConnected}
    />
  );
  return (
    <AppSafeArea style={{ flex: 1, backgroundColor: theme.white }}>
      <ImageBackground
        source={homeBG}
        style={{
          width: phoneWidth,
          height: phoeHeight,
          backgroundColor: theme.white,
          right: 0,
        }}
      >
        <ChatHeader
          navigation={navigation}
          groupId={roomId}
          creaded_by={groupDetails?.created_by}
          roomDetails={route?.params?.participantDetails}
          onPressBack={() => navigation.goBack()}
          name={route?.params?.isGroup ? groupName : name}
          onlineStatus={onlineStatus}
          profileImage={image}
          isGroup={route?.params?.isGroup}
        />
        <KeyboardAvoidingView
          behavior="padding"
          keyboardVerticalOffset={headerHeight}
          style={{ flex: 1 }}
        >
          <AppView style={styles.messagesContainer}>
            <AppList
              data={messages}
              ref={flatListRef}
              ItemSeparatorComponent={() => <AppView style={{ height: 10 }} />}
              contentContainerStyle={styles.contentContainer}
              renderItem={renderMessage}
              //inverted
            />
          </AppView>
          <ChatTextInput
            //onFocus={() => _scrollToBottom()}
            sendMessage={sendMessage}
            handleImagePickedVideo={handleImagePickedVideo}
            handleImagePicked={handleImagePicked}
          />
        </KeyboardAvoidingView>
      </ImageBackground>
      <Preview
        visible={previewVisible}
        imageUri={previewImage}
        onClose={() => setPreviewVisible(false)}
        onSend={_handleSend}
      />
    </AppSafeArea>
  );
};

export default ChatMessages;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
  },
  messagesContainer: {
    //flex: isIOS ? 0.9 : 1,
    flex: 0.9,
    padding: 10,
  },
  contentContainer: {
    flexGrow: 1,
    marginHorizontal: 5,
    paddingBottom: 0, // Prevent extra padding at bottom
  },
  messageContainer: {
    maxWidth: "80%",
    padding: 10,
    borderRadius: 20,
  },
  imageContainer: {
    borderRadius: 10,
    //overflow: 'hidden',
  },
  image: {
    width: 150,
    height: 150,
    borderRadius: 10,
  },
  sentMessage: {
    alignSelf: "flex-end",
    backgroundColor: "#E9DFFF",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 0,
  },
  receivedMessage: {
    backgroundColor: "#FFFFFF",
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "#E9E4F3",
    borderTopLeftRadius: 0,
    borderTopRightRadius: 28,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: "#00000008",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },

  timestamp: {
    color: "#000",
    marginRight: 4,
  },
  inputContainer: {
    width: phoneWidth - 85,

    alignItems: "center",
    backgroundColor: "#FFFF",
    borderWidth: 1,
    borderColor: "#E2DFED",
    borderRadius: 8,
  },
  input: {
    flex: 1,
    padding: 10,

    marginRight: 10,
    maxHeight: 100,
  },
  attachmentButton: {
    marginRight: 10,
  },
  downloadIcon: {
    width: 18,
    height: 18,
    marginTop: 5,
    //marginRight: 10,
  },
  attachmentIcon: {
    width: 24,
    height: 24,
    marginRight: 10,
  },

  sendButtonText: {
    color: "#FFFFFF",
    fontWeight: "bold",
  },
});
