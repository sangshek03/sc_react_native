import { StyleSheet, Text, View } from "react-native";
import React, { useContext, useEffect, useState } from "react";
import {
  AppFastImage,
  AppList,
  AppSafeArea,
  AppText,
  AppView,
} from "../../../res/components/commonComponents";
import { TouchableOpacity } from "react-native";
import Chatback from "../../../res/assets/svg/chatback.svg";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import { apptheme } from "../../../res/Theme/theme";
import ContactIcon from "../../../res/assets/svg/contactpic.svg";
import NetworkManager from "../../../res/Network/NetworkManager";
import { CONTACT_LIST, CREATE_ROOM } from "../../../res/Network/URL";
import { isAndroid, Logger } from "../../../res/Helper";
import Utility from "../../utils/Utility";
const ContactScreen = ({ navigation }: any) => {
  const theme = useContext(ThemeContext);
  const [contacts, setContacts] = useState([]);
  useEffect(() => {
    _getContactList();
  }, []);

  const _getContactList = async () => {
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        `${CONTACT_LIST}?page=1&perPage=100`,
        undefined,
        false
      );
      Logger.log("contact list response", res);
      if (res != undefined) {
        setContacts(res?.data?.list);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  const _createRoom = async (item: any) => {
    const param = {
      participantId: item?._id, // Required
    };

    try {
      const response = await NetworkManager.networkManagerInstance?.post(
        CREATE_ROOM,
        param,
        true
      );
      Logger.log("create room response", response);
      if (response?.code == 201) {
        navigation.goBack();
      } else {
        Utility.sharedInstance.showToast(response?.message);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  const _renderItem = ({ item }: any) => {
    return (
      <TouchableOpacity
        onPress={() => _createRoom(item)}
        style={styles.contactItem}
      >
        <AppView style={styles.circle}>
          <ContactIcon />
        </AppView>
        <AppText style={{ ...apptheme.h18, color: theme.primaryBlack }}>
          {item.name}
        </AppText>
      </TouchableOpacity>
    );
  };
  return (
    <AppSafeArea style={{ flex: 1, backgroundColor: theme.white }}>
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
          {"Select Contact"}
        </AppText>
      </TouchableOpacity>
      <AppList
        data={contacts}
        ItemSeparatorComponent={() => <AppView style={{ height: 10 }} />}
        contentContainerStyle={{
          marginTop: 20,
          marginHorizontal: 15,
          paddingBottom: 20,
        }}
        renderItem={_renderItem}
      />
    </AppSafeArea>
  );
};

export default ContactScreen;

const styles = StyleSheet.create({
  backButton: {
    marginLeft: 15,
    flexDirection: "row",
    alignItems: "center",
    marginTop: isAndroid ? 20 : 0,
  },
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
