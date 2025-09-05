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
import { withImagePreview } from "../../../res/HOC/withImagePreview";
import { useRealm } from "@realm/react";
import { useChatRooms } from "../../hooks/useChatRooms";

const Group = (props: any) => {
  const { navigation, chatData, searchValue } = props;
  const {
    setAllChat,
    allchat,
    user,
    setUser,
    clearAllChat,
    clearGroupList,
    setGroupList,
    groupList,
    isGroupNotificationReceived,
    setIsGroupNotificationReceived,
    tabIndex,
  } = useStore();
  const [refreshing, setrefreshing] = useState(false);
  const { isForeground } = useAppVisibility();

  const realm = useRealm();
  const { chatRooms, loading, loadChatRooms } = useChatRooms(
    realm,
    user?._id || ""
  );

  useFocusEffect(
    React.useCallback(() => {
      clearGroupList();
      if (tabIndex == 1) {
        _getContactList();
      }
    }, [searchValue, tabIndex])
  );

  useEffect(() => {
    if (isForeground || isGroupNotificationReceived) {
      _getContactList();
      setIsGroupNotificationReceived(false);
    }
  }, [isGroupNotificationReceived, isForeground]);

  // Update groupList from realm groups
  useEffect(() => {
    if (!chatRooms) {
      setGroupList([]);
      return;
    }
    let groups = chatRooms.filter((room: any) => room.roomDetails.isGroup);
    if (searchValue) {
      const q = String(searchValue).toLowerCase();
      groups = groups.filter((room: any) =>
        String(room.roomDetails.groupName || "")
          .toLowerCase()
          .includes(q)
      );
    }
    setGroupList(groups);
  }, [chatRooms, searchValue, setGroupList]);

  const _getContactList = async () => {
    try {
      if (user?._id && realm) {
        await loadChatRooms(realm);
      }
    } catch (error) {
      Logger.log("error", error);
    } finally {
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
      } else {
        clearGroupList();
      }
    } catch (error) {
      clearGroupList();
      Logger.log(error);
    }
  };

  const _renderItem = (item: any) => {
    const { message_details } = item?.item?.roomDetails || {};
    const {
      message,
      lastMessageTime,
      messageType,
      unRead_count,
      senderId,
      senderName,
      actionName,
    } = message_details || {};
    //const chatKey = MasterDecrypt(item?.item?.roomDetails?.chat_encryptedId);
    const encryptedMessage = message;
    const decryptedMessage =
      messageType == "left" ||
      messageType == "added" ||
      messageType == "removed"
        ? message
        : message
        ? decrypt(encryptedMessage)
        : "";
    const { groupName, image } = item?.item?.roomDetails || {};
    return (
      <ChatListCard
        name={groupName}
        lastMessage={decryptedMessage.toString()}
        imageUrl={image}
        senderId={senderId}
        senderName={senderName}
        actionName={actionName}
        time={lastMessageTime}
        isGroup={true}
        messageType={messageType}
        unreadCount={unRead_count}
        onPress={() =>
          navigation.navigate(RouteNames.chatmessages, {
            roomId: item?.item?._id,
            userId: item?.item?.userId,
            roomDetails: item?.item?.roomDetails,
            participantList: item?.item?.roomDetails?.participant_list,
            participantDetails: {
              ...item?.item?.roomDetails?.participant_list[0]
                .participant_details,
              isBlocked: item?.item?.roomDetails?.participant_list[0].isBlocked,
            },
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
        data={groupList}
        contentContainerStyle={{ paddingTop: isAndroid ? 10 : 5 }}
        renderItem={_renderItem}
      />
    </AppView>
  );
};

const styles = StyleSheet.create({});

export default Group;
