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
  Linking,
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
import RenderHtml from "react-native-render-html";

const FeedChat = ({ route, navigation }: any) => {
  Logger.log("route", route?.params);
  const { name, image, messageList, uniqueId, lastMessage } =
    route?.params?.feed;
  const source = {
    html: lastMessage?.content,
  };
  const theme = useContext(ThemeContext);
  const flatListRef = useRef<FlatList>(null);
  // Keep right padding minimal for long texts; rely on minWidth for short texts
  const textRightPadding = 12;
  const textMinWidth = 64; // ensure room for time (+ticks for sent)
  const readableDate = new Date(lastMessage?.pubDate).toLocaleString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const renderMessage = (item: any) => {
    const { sender, message, timestamp } = item.item;
    const isLikelySingleLine =
      typeof message === "string" &&
      message.indexOf("\n") === -1 &&
      message.length <= 12;

    return (
      <AppView>
        <AppText style={{}}>{sender}</AppText>
        <AppView
          style={{
            paddingRight: isLikelySingleLine ? 8 : textRightPadding,
            paddingBottom: isLikelySingleLine ? 6 : 20,
            minWidth: isLikelySingleLine ? undefined : textMinWidth,
            ...styles.messageContainer,
            ...styles.receivedMessage,
          }}
        >
          {isLikelySingleLine ? (
            <AppView isRow style={{ alignItems: "flex-end", flexShrink: 1 }}>
              <AppText
                style={{
                  ...apptheme.h15,
                  padding: 4,
                  top: isAndroid ? 2 : 0,
                  color: theme.primaryBlack,
                }}
              >
                {message}
              </AppText>
              <AppText
                style={{
                  ...apptheme.h13,
                  //flex: 0.16,
                  color: theme.color89,
                  alignSelf: "flex-end",
                }}
              >
                {new Date(timestamp).toLocaleString(undefined, {
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })}
              </AppText>
            </AppView>
          ) : (
            <>
              <AppText
                style={{
                  ...apptheme.h15,
                  padding: 4,
                  flexShrink: 1,
                  top: isAndroid ? 2 : 0,
                  color: theme.primaryBlack,
                }}
              >
                {message}
              </AppText>

              <AppView
                isRow
                style={{
                  position: "absolute",
                  right: 10,
                  bottom: 5,
                  marginTop: 5,
                  alignSelf: "flex-end",
                }}
              >
                <AppText
                  style={{
                    ...apptheme.h13,
                    //flex: 0.16,
                    color: theme.color89,
                  }}
                >
                  {new Date(timestamp).toLocaleString(undefined, {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: true,
                  })}
                </AppText>
              </AppView>
            </>
          )}
        </AppView>
      </AppView>
    );
  };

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
          onPressBack={() => navigation.goBack()}
          name={name}
          profileImage={image}
          isFeedChat
        />

        <AppView style={styles.messagesContainer}>
          {uniqueId == "ASTRO_AdFEMDYCUQPS0" ? (
            <AppList
              data={messageList}
              ref={flatListRef}
              ItemSeparatorComponent={() => <AppView style={{ height: 10 }} />}
              contentContainerStyle={styles.contentContainer}
              renderItem={renderMessage}
              //inverted
            />
          ) : (
            <AppView
              style={{
                ...styles.messageContainer,
                ...styles.receivedMessage,
                padding: 10,
              }}
            >
              <RenderHtml
                contentWidth={phoneWidth}
                source={source}
                tagsStyles={{
                  a: {
                    color: "#1a73e8",
                    textDecorationLine: "underline",
                    fontSize: 16,
                  },
                  font: {
                    fontSize: 14,
                    color: "#6f6f6f",
                  },
                }}
              />
              <AppText style={{ ...apptheme.h15, color: theme.primaryBlack }}>
                {lastMessage?.title}
              </AppText>
              <TouchableOpacity
                onPress={() => Linking.openURL(lastMessage?.link)}
              >
                <AppText style={{ ...apptheme.h15, color: "blue" }}>
                  {lastMessage?.link}
                </AppText>
              </TouchableOpacity>
              <AppText style={{ ...apptheme.h14, color: theme.color89 }}>
                {readableDate}
              </AppText>
            </AppView>
          )}
        </AppView>
      </ImageBackground>
    </AppSafeArea>
  );
};

export default FeedChat;

const styles = StyleSheet.create({
  messagesContainer: {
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
    padding: 5,
    borderRadius: 20,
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
});
