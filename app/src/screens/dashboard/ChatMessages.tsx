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
  SOCKET_URL,
} from "../../../res/Network/URL";
import NetworkManager from "../../../res/Network/NetworkManager";
import useStore from "../../zustand/store";
import { useChatUpload } from "../../../res/hooks/useChatUpload";
interface Message {
  senderId: string;
  message: string;
  messageType: string;
  send_timeStamp: number;
  senderDetails?: any;
  createdAt?: string;
  isSendByUser?: boolean;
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

const ChatMessages = (props: any) => {
  Logger.log("route", props?.route?.params);
  const { name, image, onlineStatus } =
    props?.route?.params?.participantDetails;
  const roomId = props?.route?.params?.item?._id;
  const [chatKey, setChatKey] = useState<any>();
  const { navigation } = props;
  const headerHeight = useHeaderHeight();
  const theme = useContext(ThemeContext);
  const { user } = useStore();
  const [messages, setMessages] = useState<ChatListItem[]>([]);
  const { uploadChatMedia, uploadedUrl, upload_Url } = useChatUpload();
  const flatListRef = useRef<FlatList>(null);
  const socketRef = useRef<Socket | null>(null);
  const [isSocketConnected, setIsSocketConnected] = useState(false);

  useEffect(() => {
    const socket = initSocket(`${SOCKET_URL}?userId=${user?._id}`);
    socketRef.current = socket;

    _getChatKey(props?.route?.params?.item?.roomDetails?.chat_encryptedId);
    _getMessages();
    if (!isSocketConnected) {
      socket.on("connect", () => {
        Logger.log("Socket connected!");
        setIsSocketConnected(true);
      });
    }
    socket.on("connect_error", (err) => {
      Logger.log("❌ Connection error:", err.message);
      disconnectSocket();
    });
    socket.on("error", (err) => {
      Logger.log("⚠️ Socket error from server:", err);
    });
    const data = {
      roomId: roomId,
      roomType: "one-to-one",
    };
    socket.emit("join_room", data);

    const handleReceiveMessage = (data: Message) => {
      console.log("receive_messages", data);
      setMessages((prev) => [...prev, { type: "message", message: data }]);
      _scrollToBottom();
    };

    socket.on("receive_messages", handleReceiveMessage);
    socket.on("user_deleted", (data) => {
      Logger.log("user_deleted", data);
    });
    return () => {
      const LeaveRoom = {
        roomId: roomId,
        roomType: "one-to-one",
      };
      socket.emit("leaveRoom", LeaveRoom);
      disconnectSocket();
    };
  }, []);

  const _getChatKey = async (encryptedId: string) => {
    try {
      const aesKey = deriveAesKey(encryptedId);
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
          });
        });

        setMessages(flattened);
        _scrollToBottom();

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
    const uploadedPath = await uploadChatMedia({
      fileUri: pickerResult[0].uri,
      fileName: pickerResult[0].name || "",
      fileType: pickerResult[0].type || "",
      mediaType: type,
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
        messageType: type,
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

    if (result) {
      const uploadedPath = await uploadChatMedia({
        fileUri: result.path,
        fileName: result.filename,
        fileType: result.mime,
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
    }
  };

  const sendMessage = (text: string) => {
    if (text.trim()) {
      const encryptedMessage = encrypt(text, chatKey);
      Logger.log("encryptedMessage", encryptedMessage);
      const newMessage: any = {
        roomId: roomId,
        sender_name: name,
        roomName: name,
        senderId: user?._id,
        message: encryptedMessage,
        messageType: "text", // text,image,video,voice, doc, sticker
        send_timeStamp: Math.floor(Date.now() / 1000), // In seconds
      };
      Logger.log("send_message", newMessage);
      socketRef.current?.emit("send_messages", newMessage);

      // const newMessage: Message = {
      //   id: Date.now(),
      //   type: "text",
      //   text: text.trim(),
      //   image: "",
      //   isSent: true,
      //   timestamp: new Date().toLocaleTimeString("en-US", {
      //     hour: "2-digit",
      //     minute: "2-digit",
      //     hour12: false,
      //   }),
      // };

      //setMessages((prev) => [newMessage, ...prev]);
      setMessages((prev) => [
        ...prev,
        { type: "message", message: newMessage },
      ]);
      _scrollToBottom();
    }
  };

  // const renderMessage = ({ item }: { item: Message }) => (
  //   <RenderMessages item={item} />
  // );

  const _scrollToBottom = () => {
    if (messages?.length > 0) {
      flatListRef.current?.scrollToIndex({
        index: messages.length - 1,
        animated: true,
      });
    }
  };

  const renderMessage = ({
    item,
  }: {
    item: { type: "message"; message: Message } | { type: "date"; _id: string };
  }) => <RenderMessages item={item} chatKey={chatKey} />;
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
          onPressBack={() => navigation.goBack()}
          name={name}
          onlineStatus={onlineStatus}
          profileImage={image}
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
            onFocus={() => _scrollToBottom()}
            sendMessage={sendMessage}
            handleImagePickedVideo={handleImagePickedVideo}
            handleImagePicked={handleImagePicked}
          />
        </KeyboardAvoidingView>
      </ImageBackground>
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
