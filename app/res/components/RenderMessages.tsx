import React, { useContext, useState } from "react";
import { ActivityIndicator, Alert, StyleSheet, TouchableOpacity } from "react-native";
import {
  AppView,
  AppText,
  AppFastImage,
  AppIcon,
  AppIconTouchable,
} from "./commonComponents";
import { apptheme } from "../Theme/theme";
import Utility, { decrypt, decryptChatMessage } from "../../src/utils/Utility";
import { clockIcon, downlaodIcon } from "../assets/Assets";
import SingleTick from "../assets/svg/singletick.svg";
import DoubleTick from "../assets/svg/doubletick.svg";
import { ThemeContext } from "../Theme/ThemeContext";
import useStore from "../../src/zustand/store";
import { ASSET_URL } from "../Network/URL";
import { isAndroid, Logger } from "../Helper";
import moment from "moment";
import useNetworkStatus from "../hooks/useNetworkStatus";
import Preview from "./Preview";
import VideoPlayer from "../../src/screens/VideoPlayer";
import PlayIcon from "../assets/svg/playicon.svg";
import Delivered from "../assets/svg/delivered.svg";
import DocumentMessage from "./DocumentMessage";
import AudioMessage from "./AudioMessage";
import { AudioPlayerProvider } from "./AudioPlayerProvider";
import Clipboard from "@react-native-clipboard/clipboard";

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
}
// const RenderMessages: React.FC<RenderMessagesProps> = ({ item }) => {
//   Logger.log("item", item);
//   const theme = useContext(ThemeContext);
//   const { user } = useStore();
//   const senderId =
//     item?.type === "message"
//       ? item.message?.senderId ?? item.message?.senderDetails?.[0]?._id
//       : undefined;
//       if (item.type === "date") {
//         // 🔹 Render date separator
//         return (
//           <AppView style={{ alignItems: "center", marginVertical: 10 }}>
//             <AppText style={{ ...apptheme.h14, color: theme.color89 }}>
//               {item._id}
//             </AppText>
//           </AppView>
//         );
//       }
//   return (
//     <AppView style={{ flex: 1 }}>
//       {item.type === "message" ? (
//         item.message.messageType == "image" ? (
//           <AppView
//             style={{
//               ...styles.mediaContainer,
//               alignSelf: senderId == user?._id ? "flex-end" : "flex-start",
//             }}
//           >
//             <AppFastImage
//               source={{ uri: item.message.message }}
//               style={styles.image}
//             />

//             {item.message.messageType == "image" && (
//               <AppIconTouchable
//                 onPress={() => Utility.sharedInstance.download(item.message)}
//                 source={downlaodIcon}
//                 iconstyle={{
//                   ...styles.downloadIcon,
//                   alignSelf: "flex-end",
//                 }}
//               />
//             )}
//           </AppView>
//         ) : (
//           <AppView
//             style={{
//               ...styles.messageContainer,
//               ...(senderId == user?._id
//                 ? styles.sentMessage
//                 : styles.receivedMessage),
//             }}
//           >
//             <AppText
//               style={{ ...apptheme.h15, padding: 5, color: theme.primaryBlack }}
//             >
//               {item.message.message}
//             </AppText>

//             <AppView
//               isRow
//               style={{
//                 alignItems: "center",
//                 alignSelf: "flex-end",
//                 marginTop: 5,
//               }}
//             ></AppView>
//           </AppView>
//         )
//       ) : null}
//       <AppView
//         isRow
//         style={{
//           marginTop: 5,
//           alignItems: "center",
//           alignSelf: senderId == user?._id ? "flex-end" : "flex-start",
//         }}
//       >
//         <AppText
//           style={{
//             ...apptheme.h13,
//             flex: 0.16,
//             color: theme.color89,
//           }}
//         >
//           {new Date(item.message.send_timeStamp * 1000).toLocaleString(
//             undefined,
//             {
//               hour: "2-digit",
//               minute: "2-digit",
//               hour12: true,
//             }
//           )}
//         </AppText>
//         {/* {item.senderId == user?._id ? <SingleTick /> : <DoubleTick />} */}
//       </AppView>
//     </AppView>
//   );
// };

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
}) => {
  const theme = useContext(ThemeContext);
  const { user } = useStore();
  const [fullscreen, setFullscreen] = useState(false);
  const copyToClipboard = (message:string) => {
    Clipboard.setString(message);
    // Utility.sharedInstance.showToast('Message Copied!')
 };
  const [currentPlayingId, setCurrentPlayingId] = useState<string | null>(null);
  const [positions, setPositions] = useState<{ [id: string]: number }>({});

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

    return (
      <AppView style={{ alignItems: "center", marginVertical: 5 }}>
        <AppText style={{ ...apptheme.h14, color: theme.color89 }}>
          {removedByName + " removed " + removedName}
        </AppText>
      </AppView>
    );
  }

  if (item.type === "message" && item.message.messageType == "added") {
    const addedByName = item?.message?.sender_name
      ? item?.message?.sender_name
      : item?.message?.senderDetails?.[0]?.name;

    const addedToName = item?.message?.addedTo_name
      ? item?.message?.addedTo_name
      : item?.message?.actionDetails?.[0]?.name;
    return (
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
  const fileType =
    message.messageType === "text"
      ? "text"
      : message.messageType === "images"
      ? "images"
      : message.messageType === "videos"
      ? "videos"
      : message.messageType === "audios"
      ? "audios"
      : "documents";

  const chatMessage =
    message?.messageType == "left" ||
    message?.messageType == "added" ||
    message?.messageType == "removed"
      ? ""
      : message
      ? decrypt(message?.message ?? item.message)
      : "";
  Logger.log("message", message?.message);
  return (
    <AppView style={{ flex: 1 }}>
      {fileType === "images" ? (
        <>
          {isGroup && (
            <AppText
              style={{
                ...(senderId == user?._id
                  ? { alignSelf: "flex-end" }
                  : { alignSelf: "flex-start" }),
              }}
            >
              {senderId != user?._id &&
                (message?.sender_name ?? message?.senderDetails?.[0]?.name)}
            </AppText>
          )}
          <TouchableOpacity
            onPress={() =>
              onPressMedia!(`${ASSET_URL}${chatMessage}`, fileType)
            }
            style={{
              ...styles.mediaContainer,
              alignSelf: senderId == user?._id ? "flex-end" : "flex-start",
            }}
          >
            <AppFastImage
              resizeMode="contain"
              source={
                message.uploadStatus === "uploading"
                  ? { uri: chatMessage }
                  : { uri: `${ASSET_URL}${chatMessage}` }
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
            {/* {senderId != user?._id && (
            <AppIconTouchable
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
              onPress={() =>
                Utility.sharedInstance.download(message, chatMessage)
              }
              source={downlaodIcon}
              iconstyle={{
                ...styles.downloadIcon,
              }}
            />
          )} */}
          </TouchableOpacity>
        </>
      ) : fileType === "videos" ? (
        <AppView
          style={{
            ...styles.mediaContainer,
            alignSelf: senderId == user?._id ? "flex-end" : "flex-start",
          }}
        >
          <TouchableOpacity
            onPress={() => {
              setFullscreen(!fullscreen);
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
          <VideoPlayer
            background={
              message?.uploadStatus === "uploading"
                ? chatMessage
                : `${ASSET_URL}${chatMessage}`
            }
            fullscreen={fullscreen}
            paused={true}
            controls={false}
          />
        </AppView>
      ) : fileType === "documents" ? (
        <AppView
          style={{
            ...styles.documentmediaContainer,
            alignSelf: senderId == user?._id ? "flex-end" : "flex-start",
          }}
        >
          <DocumentMessage
            uri={`${ASSET_URL}${chatMessage}`}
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
      ) : fileType === "audios" ? (
        <AppView
          isRow
          style={{
            ...styles.audioContainer,
            alignSelf: senderId == user?._id ? "flex-end" : "flex-start",
          }}
        >
          <AudioPlayerProvider>
            <AudioMessage
              path={`${ASSET_URL}${chatMessage}`}
              messageId={message.media_name}
            />
          </AudioPlayerProvider>
        </AppView>
      ) : fileType === "text" ? (
        <>
          {isGroup && (
            <AppText
              style={{
                ...(senderId == user?._id
                  ? { alignSelf: "flex-end" }
                  : { alignSelf: "flex-start" }),
              }}
            >
              {senderId != user?._id && message.senderDetails?.[0]?.name}
            </AppText>
          )}
          {chatMessage && (
            <AppView
              style={{
                ...styles.messageContainer,
                ...(senderId == user?._id
                  ? styles.sentMessage
                  : styles.receivedMessage),
              }}
            >
             {/* <TouchableOpacity onLongPress={()=>{copyToClipboard(chatMessage.toString())}}> */}
              <AppText
                style={{
                  ...apptheme.h15,
                  padding: 4,
                  top: isAndroid ? 2 : 0,
                  color: theme.primaryBlack,
                }}
              >
                {chatMessage.toString()}
              </AppText>
              {/* </TouchableOpacity> */}
            </AppView>
          )}
        </>
      ) : null}

      {chatMessage && (
        <AppView
          isRow
          style={{
            marginTop: 5,
            alignItems: "center",
            alignSelf: senderId == user?._id ? "flex-end" : "flex-start",
          }}
        >
          <AppText
            style={{
              ...apptheme.h13,
              //flex: 0.16,
              color: theme.color89,
            }}
          >
            {new Date(message.send_timeStamp * 1000).toLocaleString(undefined, {
              hour: "2-digit",
              minute: "2-digit",
              hour12: true,
            })}
          </AppText>
          {senderId === user?._id
            ? (() => {
                const seenDetails = message?.seen_details || [];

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
            : null}
        </AppView>
      )}
    </AppView>
  );
};

const styles = StyleSheet.create({
  messageContainer: {
    maxWidth: "80%",
    padding: 8,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  mediaContainer: {
    width: 174,
    height: 136,
    borderWidth: 1,
    borderColor: "#E9E4F3",
    borderRadius: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  documentmediaContainer: {
    width: 174,
    height: 136,
    borderWidth: 1,
    borderColor: "#E9E4F3",
  },
  audioContainer: {
    width: 224,
    height: 58,
    borderWidth: 1,
    borderRadius: 6,
    borderColor: "#E9E4F3",
    alignItems: "center",
  },
  image: {
    width: 174,
    height: 136,
    //aspectRatio: 3 / 2,
    borderRadius: 1,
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
  downloadIcon: {
    width: 30,
    height: 30,

    //marginTop: 8,
    //margin: 10,
  },
});

export default RenderMessages;
