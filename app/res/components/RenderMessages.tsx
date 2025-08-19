import React, { useContext } from "react";
import { StyleSheet, TouchableOpacity } from "react-native";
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
interface Message {
  senderId: string;
  message: string;
  messageType: string;
  send_timeStamp: number;
  senderDetails?: any;
  read_status?: string;
  readStatus?: boolean;
}

// interface RenderMessagesProps {
//   item: Message;
// }
interface RenderMessagesProps {
  item: { type: "date"; _id: string } | { type: "message"; message: Message };
  chatKey?: string;
  isConnected?: boolean;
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
}) => {
  const theme = useContext(ThemeContext);
  const { user } = useStore();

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
  const message = item.message;
  const senderId = message?.senderId ?? message?.senderDetails?.[0]?._id;
  const isImage = message.messageType === "image";
  const chatMessage =
    message?.messageType == "left"
      ? ""
      : message
      ? decrypt(message?.message ?? item.message, chatKey)
      : "";

  return (
    <AppView style={{ flex: 1 }}>
      {isImage ? (
        <AppView
          style={{
            ...styles.mediaContainer,
            alignSelf: senderId == user?._id ? "flex-end" : "flex-start",
          }}
        >
          <AppFastImage
            source={{ uri: `${ASSET_URL}${chatMessage}` }}
            style={styles.image}
          />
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
        </AppView>
      ) : (
        <AppView
          style={{
            ...styles.messageContainer,
            ...(senderId == user?._id
              ? styles.sentMessage
              : styles.receivedMessage),
          }}
        >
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
        </AppView>
      )}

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
        {/* {senderId == user?._id && message?.readStatus && <DoubleTick />}
        {senderId == user?._id && message.read_status == "pending" ? (
          <AppIcon
            source={clockIcon}
            iconstyle={{ marginLeft: 4, width: 12, height: 12 }}
          />
        ) : null}
        {senderId == user?._id && message.read_status == "sent" && (
          <SingleTick />
        )}

        {senderId == user?._id && message.read_status == "delivered" && (
          <DoubleTick />
        )}
        {senderId == user?._id && message.read_status == "seen" && (
          <DoubleTick />
        )} */}
      </AppView>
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
  image: {
    width: 174,
    height: 136,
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
