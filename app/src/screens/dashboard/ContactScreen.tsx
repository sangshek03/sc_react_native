import {
  Alert,
  PermissionsAndroid,
  StyleSheet,
  Text,
  View,
} from "react-native";
import React, { useContext, useEffect, useState } from "react";
import {
  AppFastImage,
  AppIcon,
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
import { CHECKUSER, CONTACT_LIST, CREATE_ROOM } from "../../../res/Network/URL";
import {
  getBestNumber,
  isAndroid,
  Logger,
  sendInvite,
  splitNumber,
} from "../../../res/Helper";
import Utility, { addQueryParamsToUrl } from "../../utils/Utility";
import Contacts from "react-native-contacts";
import { RouteNames } from "../../../res/navigation/routenames";
import HomerSearchBar from "../../../res/components/HomerSearchBar";
import { reset } from "../../../res/navigation/rootNavigation";

const ContactScreen = ({ navigation }: any) => {
  const theme = useContext(ThemeContext);
  const [contacts, setContacts] = useState<any>([]);

  useEffect(() => {
    _getContactList();
  }, []);

  const _getContactList = async () => {
    if (isAndroid) {
      PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_CONTACTS)
        .then((res) => {
          if (res === PermissionsAndroid.RESULTS.GRANTED) {
            Contacts.getAll()
              .then((allContacts) => {
                Logger.log("allContacts", allContacts);
                const cleaned = allContacts.map((c) => {
                  const best = getBestNumber(c.phoneNumbers);
                  const { countryCode, number } = splitNumber(best);

                  return {
                    id: c.recordID,
                    name: c.displayName,
                    countryCode,
                    number,
                    thumbnailPath: c.thumbnailPath,
                  };
                });
                const uniqueContacts = Array.from(
                  new Map(
                    cleaned.map((c) => [c.countryCode + c.number, c])
                  ).values()
                );
                const sorted = uniqueContacts.sort((a, b) => {
                  if (a?.name! < b?.name!) return -1;
                  if (a?.name! > b?.name!) return 1;
                  return 0;
                });

                Logger.log("sorted", sorted);
                setContacts(sorted);
              })
              .catch((e) => console.log(e));
          } else {
            navigation.goBack();
          }
        })
        .catch((error) => {
          navigation.goBack();
        });
    } else {
      Contacts.getAll()
        .then((allContacts) => {
          Logger.log("allContacts", allContacts);

          const cleaned = allContacts.map((c) => {
            const best = getBestNumber(c.phoneNumbers);
            const { countryCode, number } = splitNumber(best);

            return {
              id: c.recordID,
              name: c.givenName,
              countryCode,
              number,
              thumbnailPath: c.thumbnailPath,
            };
          });

          const sorted = cleaned.sort((a, b) => {
            if (a?.name! < b?.name!) return -1;
            if (a?.name! > b?.name!) return 1;
            return 0;
          });

          Logger.log("sorted", sorted);
          setContacts(sorted);
        })
        .catch((e) => console.log(e));
    }
  };

  const _createRoom = async (userDetails: any) => {
    const param = {
      participantId: userDetails?._id, // Required
    };

    try {
      const response = await NetworkManager.networkManagerInstance?.post(
        CREATE_ROOM,
        param,
        true
      );
      Logger.log("create room response", response);
      if (response != undefined) {
        if (response?.code == 201) {
          navigation.replace(RouteNames.chatmessages, {
            chat_encryptedId: response?.data?.chat_encryptedId,
            roomId: response?.data?.uniqueId,
            participantDetails: userDetails,
            userId: response?.data?.created_by,
          });
        } else {
          navigation.replace(RouteNames.chatmessages, {
            chat_encryptedId: response?.data?.chat_encryptedId,
            roomId: response?.data?.roomId,
            participantDetails: userDetails,
            userId: response?.data?.created_by,
          });

          //Utility.sharedInstance.showToast(response?.message);
        }
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  const _checkUser = async (item: any) => {
    const params = {
      countryCode: item?.countryCode?.split("+")[1],
      phoneNumber: item?.number,
    };
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        addQueryParamsToUrl(CHECKUSER, params),
        undefined,
        true
      );
      Logger.log("check user res", res);
      if (res != undefined) {
        if (res?.userExists) {
          _createRoom(res?.userDetails);
        } else {
          Alert.alert(
            "Invite to Siren",
            `${item.name} is not on Siren yet. Do you want to invite them?`,
            [
              { text: "Cancel", style: "cancel" },
              {
                text: "Invite",
                onPress: () => {
                  sendInvite(item.number, item.name);
                },
              },
            ]
          );
        }
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  const _renderItem = ({ item }: any) => {
    return (
      item?.name && (
        <TouchableOpacity
          onPress={() => _checkUser(item)}
          style={styles.contactItem}
        >
          {item?.thumbnailPath ? (
            <AppIcon
              source={{ uri: item?.thumbnailPath }}
              iconstyle={{
                width: 46,
                height: 46,
                borderRadius: 100,
                marginRight: 10,
              }}
            />
          ) : (
            <AppView style={styles.circle}>
              <ContactIcon />
            </AppView>
          )}

          <AppText style={{ ...apptheme.h18, color: theme.primaryBlack }}>
            {item.name}
          </AppText>
        </TouchableOpacity>
      )
    );
  };

  const _searchContact = (text: string) => {
    if (text == "") {
      _getContactList();
    } else {
      const filteredContacts = contacts.filter((contact: any) => {
        return contact?.name?.toLowerCase().includes(text.toLowerCase());
      });
      setContacts(filteredContacts);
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
      <AppView style={{ marginTop: 15 }}>
        <HomerSearchBar onChangeText={(text: string) => _searchContact(text)} />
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
