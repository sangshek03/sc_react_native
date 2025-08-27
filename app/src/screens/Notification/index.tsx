import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import React, { useEffect, useState } from "react";
import {
  AppSafeArea,
  AppText,
  AppView,
  AppList,
  AppFastImage,
} from "../../../res/components/commonComponents";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import { apptheme } from "../../../res/Theme/theme";
import Chatback from "../../../res/assets/svg/chatback.svg";
import { useNavigation } from "@react-navigation/native";
import { useContext } from "react";
import NetworkManager from "../../../res/Network/NetworkManager";
import {
  ASSET_URL,
  NOTIFICATION_LIST,
  NOTIFICATION_READ,
} from "../../../res/Network/URL";
import { Logger, phoneWidth } from "../../../res/Helper";
import NotificationIcon from "../../../res/assets/svg/notification.svg";
import Utility from "../../utils/Utility";
const Notification = () => {
  const theme = useContext(ThemeContext);
  const navigation = useNavigation();
  const [notificationList, setNotificationList] = useState<any>([]);

  useEffect(() => {
    _getNotificationList();
  }, []);

  const _getNotificationList = async () => {
    const response = await NetworkManager.networkManagerInstance?.get(
      NOTIFICATION_LIST
    );
    Logger.log("response", response);
    if (response?.code == 200) {
      setNotificationList(response?.data?.list);
    }
  };

  const _readNotification = async (item: any) => {
    const response = await NetworkManager.networkManagerInstance?.get(
      `${NOTIFICATION_READ}/${item._id}`,
      undefined,
      false
    );
    Logger.log("notification read response", response);
    if (response?.code == 200) {
      const updatedList = notificationList.map((notification: any) => {
        if (notification._id == item._id) {
          return {
            ...notification,
            readStatus: true,
          };
        }
        return notification;
      });
      setNotificationList(updatedList);
    }
  };

  const _renderItem = ({ item }: any) => {
    return (
      <TouchableOpacity
        onPress={() => {
          _readNotification(item);
        }}
        style={{
          flexDirection: "row",
          paddingVertical: 20,
          marginHorizontal: 15,
        }}
      >
        {item.image != "" ? (
          <AppFastImage
            source={{ uri: `${ASSET_URL}${item?.image}` }}
            style={{ width: 50, height: 50, borderRadius: 100 }}
          />
        ) : (
          <AppView>
            <NotificationIcon style={{ width: 50, height: 50 }} />
          </AppView>
        )}
        <AppView
          style={{
            marginLeft: 10,
            flex: 1,
          }}
        >
          <AppText
            numberOfLines={1}
            style={{ ...apptheme.h16, color: theme.primaryBlack }}
          >
            {item?.title}
          </AppText>
          <AppText style={{ ...apptheme.h15_600, marginTop: 5 }}>
            {item?.des}
          </AppText>
        </AppView>
        <AppText
          style={{
            ...apptheme.h14_600,

            color: theme.color89,
          }}
        >
          {new Date(item.sendTime_stamp * 1000).toLocaleString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          })}
        </AppText>
        {!item.readStatus ? (
          <AppView
            style={{
              width: 8,
              height: 8,
              backgroundColor: "red",
              borderRadius: 100,
              alignSelf: "flex-end",
              right: 10,
            }}
          />
        ) : null}
      </TouchableOpacity>
    );
  };

  return (
    <AppSafeArea style={{ flex: 1 }}>
      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.backButton}
        onPress={() => {
          navigation.goBack();
        }}
      >
        <Chatback />
        <AppText
          style={{
            ...apptheme.h18,
            marginLeft: 20,

            color: theme.primaryBlack,
          }}
        >
          {"Notifications"}
        </AppText>
      </TouchableOpacity>
      <AppList
        data={notificationList}
        renderItem={_renderItem}
        ItemSeparatorComponent={() => (
          <AppView
            style={{
              height: 1,
              alignSelf: "center",
              width: phoneWidth - 50,
              backgroundColor: theme.colorF1,
            }}
          />
        )}
      />
    </AppSafeArea>
  );
};

export default Notification;

const styles = StyleSheet.create({
  backButton: {
    width: "50%",

    marginLeft: 15,
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,

    borderBottomColor: "#eee",
  },
});
