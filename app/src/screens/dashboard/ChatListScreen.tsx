import React, { useEffect, useState } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  RefreshControl,
  ScrollView,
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

const chats = [
  {
    id: "1",
    name: "John Doe",
    lastMessage: "Hey, how are you?",
    imageUrl: "https://i.pravatar.cc/150?u=a042581f4e29026704d",
    time: "3:45 PM",
    unreadCount: 2,
  },
  {
    id: "2",
    name: "Jane Smith",
    lastMessage: "Let's catch up tomorrow.",
    imageUrl: "https://i.pravatar.cc/150?u=a042581f4e29026704e",
    time: "1:30 PM",
    unreadCount: 0,
  },
  {
    id: "3",
    name: "Sam Wilson",
    lastMessage: "See you at the meeting.",
    imageUrl: "https://i.pravatar.cc/150?u=a042581f4e29026704f",
    time: "Yesterday",
    unreadCount: 5,
  },
];

const ChatListScreen = (props: any) => {
  const { navigation, chatData, searchValue } = props;
  const { setAllChat, allchat, user, setUser, clearAllChat } = useStore();
  const [refreshing, setrefreshing] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  const { isForeground } = useAppVisibility();

  useFocusEffect(
    React.useCallback(() => {
      _getUserDetails();
    }, [searchValue])
  );

  useEffect(() => {
    if (isForeground) {
      _getContactList();
    }
  }, [isForeground]);

  const _getContactList = async () => {
    try {
      const response = await NetworkManager.networkManagerInstance?.get(
        `${ROOMLIST}?isGroup=false&search=${searchValue}`,
        undefined,
        false
      );
      Logger.log("allchat response", response);
      if (response != undefined) {
        setAllChat(response?.data?.list);
      } else {
        clearAllChat();
        setAccessDenied(true);
      }
    } catch (error) {
      Logger.log("error", error);
      setrefreshing(false);
    }
  };

  const _getUserDetails = async () => {
    try {
      const response = await NetworkManager.networkManagerInstance?.get(
        USERDETAILS,
        undefined,
        false
      );
      Logger.log("response", response);
      if (response != undefined) {
        setUser(response?.data);
        _getContactList();
      }
    } catch (error) {
      Logger.log(error);
    }
  };

  const _renderItem = (item: any) => {
    const { message_details } = item?.item?.roomDetails || {};
    const { message, lastMessageTime, messageType, unRead_count } =
      message_details || {};
    const chatKey = MasterDecrypt(item?.item?.roomDetails?.chat_encryptedId);
    const encryptedMessage = message;
    const decryptedMessage =
      messageType == "left"
        ? ""
        : message
        ? decrypt(encryptedMessage, chatKey)
        : "";
    const { name, image } =
      item?.item?.roomDetails?.participant_list[0]?.participant_details || {};
    return (
      <ChatListCard
        name={name}
        lastMessage={decryptedMessage.toString()}
        imageUrl={image}
        time={lastMessageTime}
        messageType={messageType}
        unreadCount={unRead_count}
        onPress={() =>
          navigation.navigate(RouteNames.chatmessages, {
            chat_encryptedId: item?.item?.roomDetails?.chat_encryptedId,
            roomId: item?.item?._id,

            participantDetails:
              item?.item?.roomDetails?.participant_list[0].participant_details,
          })
        }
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
              _getContactList();
            }}
          />
        }
        data={allchat}
        //ListFooterComponent={() => <Feed />}
        contentContainerStyle={{ paddingTop: isAndroid ? 2 : 5 }}
        renderItem={_renderItem}
      />
      <Feed />
    </AppView>
  );
};

const styles = StyleSheet.create({});

export default ChatListScreen;
