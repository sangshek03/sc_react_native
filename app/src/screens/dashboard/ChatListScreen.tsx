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
import keys from "../../utils/keys";
import { withImagePreview } from "../../../res/HOC/withImagePreview";
import { navigateToScreen } from "../../../res/navigation/rootNavigation";

const ChatListScreen = (props: any) => {
  const { navigation, chatData, searchValue } = props;
  const {
    setAllChat,
    allchat,
    user,
    setUser,
    clearAllChat,
    isNotificationReceived,
    setIsNotificationReceived,
    setIsBlocked,
    tabIndex,
    setChatroomId,
  } = useStore();
  const [refreshing, setrefreshing] = useState(false);
  const { isForeground } = useAppVisibility();

  Logger.log("All chat data", allchat);

  useFocusEffect(
    React.useCallback(() => {
      // if (searchValue && tabIndex == 0) {
        // _getContactList();
      // } else {
        // tabIndex == 0 &&
         _getUserDetails();
      // }
    }, [])
  );

  useEffect(() => {
    if (isForeground || isNotificationReceived) {
      _getContactList();
      setIsNotificationReceived(false);
    }
  }, [isNotificationReceived, isForeground]);

  const _getContactList = async () => {
    try {
      const response = await NetworkManager.networkManagerInstance?.get(
        `${ROOMLIST}?isGroup=false&search=${searchValue ?? ""}`,
        undefined,
        false
      );
      Logger.log("allchat response", response);
      if (response != undefined) {
        setAllChat(response?.data?.list);
      } else {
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
      Logger.log("user details", response);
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
        onPress={() => {
          setIsBlocked(item?.item?.roomDetails?.participant_list[0].isBlocked);
          navigation.navigate(RouteNames.chatmessages, {
            roomId: item?.item?._id,
            userId: item?.item?.userId,
            participantDetails: {
              ...item?.item?.roomDetails?.participant_list[0]
                .participant_details,
              isBlocked: item?.item?.roomDetails?.participant_list[0].isBlocked,
            },
          });
        }}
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
