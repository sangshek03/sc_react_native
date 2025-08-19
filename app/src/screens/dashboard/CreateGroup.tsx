import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ScrollView,
} from "react-native";
import React, { useContext } from "react";
import {
  AppButton,
  AppFastImage,
  AppList,
  AppSafeArea,
  AppText,
  AppView,
} from "../../../res/components/commonComponents";
import { useNavigation } from "@react-navigation/native";
import Chatback from "../../../res/assets/svg/chatback.svg";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import { apptheme } from "../../../res/Theme/theme";
import { isAndroid } from "../../../res/Helper";
import HomerSearchBar from "../../../res/components/HomerSearchBar";
import ContactIcon from "../../../res/assets/svg/contactpic.svg";
import { useState } from "react";
import { useEffect } from "react";
import NetworkManager from "../../../res/Network/NetworkManager";
import {
  ADD_PARTICIPANT,
  ASSET_URL,
  CONTACT_LIST,
} from "../../../res/Network/URL";
import { Logger } from "../../../res/Helper";
import SelectContact from "../../../res/assets/svg/selectcontact.svg";
import Continue from "../../../res/assets/svg/continue.svg";
import { RouteNames } from "../../../res/navigation/routenames";
import Utility from "../../utils/Utility";
const CreateGroup = ({ navigation, route }: any) => {
  Logger.log("route", route);
  const theme = useContext(ThemeContext);

  const [contacts, setContacts] = useState<any>([]);

  useEffect(() => {
    _getContactList();
  }, []);

  const _getContactList = async () => {
    const url = route?.params?.fromGroup
      ? `${CONTACT_LIST}?page=1&perPage=100&groupId=${route?.params?.groupId}`
      : `${CONTACT_LIST}?page=1&perPage=100`;
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        url,
        undefined,
        false
      );
      Logger.log("contact list response", res);
      if (res != undefined) {
        const result = res?.data?.list.map((item: any) => {
          return {
            ...item,
            isSelected: false,
          };
        });
        setContacts(result);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };
  const _selectContact = (item: any) => {
    if (route?.params?.fromGroup && item.participants_exists) {
      Utility.sharedInstance.showToast(item?.participants_exists_message);
      return;
    }
    const updatedContacts = contacts.map((contact: any) => {
      if (contact._id === item._id) {
        return {
          ...contact,
          isSelected: !contact.isSelected,
        };
      }
      return contact;
    });
    setContacts(updatedContacts);
  };
  const _renderItem = ({ item }: any) => {
    return (
      <TouchableOpacity
        onPress={() => _selectContact(item)}
        style={[
          styles.contactItem,
          {
            opacity:
              route?.params?.fromGroup && item.participants_exists ? 0.5 : 1,
          },
        ]}
      >
        <AppView style={{}}>
          {item.image ? (
            <AppFastImage
              source={{ uri: `${ASSET_URL}/${item.image}` }}
              style={styles.image}
            />
          ) : (
            <AppView style={styles.circle}>
              <ContactIcon />
            </AppView>
          )}
          <AppView style={{ position: "absolute", right: 0, bottom: 0 }}>
            {item.isSelected && <SelectContact />}
          </AppView>
        </AppView>
        <AppText style={{ ...apptheme.h18, color: theme.primaryBlack }}>
          {item.name}
        </AppText>
      </TouchableOpacity>
    );
  };

  const _addParticipants = async () => {
    const params = {
      groupId: route?.params?.groupId,
      participantIds: contacts
        .filter((item: any) => item.isSelected)
        .map((item: any) => item._id),
    };
    try {
      const res = await NetworkManager.networkManagerInstance?.put(
        ADD_PARTICIPANT,
        params,
        true
      );
      Logger.log("add participants response", res);
      if (res != undefined) {
        navigation.goBack();
      }
    } catch (error) {
      Logger.log("error", error);
    }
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
        <AppView style={{ marginLeft: 20 }}>
          {route?.params?.fromGroup ? null : (
            <AppText
              style={{
                ...apptheme.h18,

                color: theme.primaryBlack,
              }}
            >
              {"Create New Group"}
            </AppText>
          )}
          <AppText style={{ color: theme.color8C }}>{"Add member"}</AppText>
        </AppView>
      </TouchableOpacity>
      <AppView style={{ marginTop: 15 }}>
        <HomerSearchBar />
      </AppView>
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

      {contacts.filter((item: any) => item.isSelected).length > 0 && (
        <AppView style={styles.selectedContactsContainer}>
          {route?.params?.fromGroup ? (
            <AppButton
              text="Add"
              onPress={() => {
                _addParticipants();
              }}
            />
          ) : (
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.continueButton}
              onPress={() => {
                navigation.navigate(RouteNames.newGroup, {
                  selectedContacts: contacts.filter(
                    (item: any) => item.isSelected
                  ),
                });
              }}
            >
              <Continue />
            </TouchableOpacity>
          )}
          {route?.params?.fromGroup ? null : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.selectedContactsList}
            >
              {contacts
                .filter((item: any) => item.isSelected)
                .map((item: any) => (
                  <AppView key={item._id} style={styles.selectedContactItem}>
                    {item.image ? (
                      <AppFastImage
                        source={{ uri: `${ASSET_URL}/${item.image}` }}
                        style={styles.image}
                      />
                    ) : (
                      <AppView style={styles.selectedContactCircle}>
                        <ContactIcon />
                      </AppView>
                    )}
                    <AppText
                      style={styles.selectedContactName}
                      numberOfLines={1}
                    >
                      {item.name.split(" ")[0]}
                    </AppText>
                  </AppView>
                ))}
            </ScrollView>
          )}
        </AppView>
      )}
    </AppSafeArea>
  );
};

export default CreateGroup;

const styles = StyleSheet.create({
  selectedContactsContainer: {
    // position: "absolute",
    //paddingHorizontal: 15,
  },
  selectedContactsList: {
    paddingVertical: 10,
  },
  selectedContactItem: {
    alignItems: "center",
    marginRight: 12,
    marginLeft: 12,
    width: 60,
  },
  selectedContactCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "#FFE9DE",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  selectedContactName: {
    fontSize: 12,
    textAlign: "center",
  },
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
  image: {
    width: 46,
    height: 46,
    borderRadius: 100,
    marginRight: 10,
  },
  continueButton: {
    position: "absolute",
    bottom: 0,
    zIndex: 999,
    width: 104,
    height: 34,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
  },
});
