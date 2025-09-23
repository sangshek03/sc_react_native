import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ScrollView,
  PermissionsAndroid,
  Alert,
  Linking,
} from "react-native";
import React, { useContext, useRef } from "react";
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
import {
  getBestNumber,
  isAndroid,
  phoneWidth,
  splitNumber,
} from "../../../res/Helper";
import HomerSearchBar from "../../../res/components/HomerSearchBar";
import ContactIcon from "../../../res/assets/svg/contactpic.svg";
import { useState } from "react";
import { useEffect } from "react";
import NetworkManager from "../../../res/Network/NetworkManager";
import {
  ADD_PARTICIPANT,
  ASSET_URL,
  CONTACT_LIST,
  UTC_NOW,
} from "../../../res/Network/URL";
import { Logger } from "../../../res/Helper";
import SelectContact from "../../../res/assets/svg/selectcontact.svg";
import Continue from "../../../res/assets/svg/continue.svg";
import { RouteNames } from "../../../res/navigation/routenames";
import Utility from "../../utils/Utility";
import Contacts from "react-native-contacts";
import Arrow from "../../../res/assets/svg/c-arrow-right.svg";
import useStore from "../../zustand/store";
import {
  getChatRoomById,
  updateChatRoomMessage,
} from "../../realm/chatRoomUtils";
import { useQuery, useRealm } from "@realm/react";
import { upsertMessage } from "../../realm/saveToRealm";
import { getData } from "../../utils/storage";

interface BackendUser {
  _id: string;
  name: string;
  phoneNumber: string;
  participants_exists: boolean;
  participants_exists_message?: string;
  image?: string;
  isBlocked?: boolean;
}

const CreateGroup = ({ navigation, route }: any) => {
  Logger.log("route", route);
  const theme = useContext(ThemeContext);
  const roomId = route?.params?.groupId;
  const { user } = useStore();
  const [contacts, setContacts] = useState<any>([]);
  const realm = useRealm();

  useEffect(() => {
    _getContactList();
  }, []);

  const _getContactList = async () => {
    const url = route?.params?.fromGroup
      ? `${CONTACT_LIST}?groupId=${route?.params?.groupId}`
      : `${CONTACT_LIST}`;
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        url,
        undefined,
        false
      );
      Logger.log("contact list response", res);
      if (res != undefined) {
        if (isAndroid) {
          PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.READ_CONTACTS
          )
            .then((ress) => {
              if (ress === PermissionsAndroid.RESULTS.GRANTED) {
                Contacts.getAll()
                  .then((allContacts) => {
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
                    const userMap = new Map<string, BackendUser>(
                      res?.data?.list?.map((u: any) => [u.phoneNumber, u])
                    );

                    const registeredContacts = sorted
                      .map((c: any) => {
                        const match = userMap.get(c.number);
                        if (match) {
                          return {
                            ...c,
                            _id: match._id,
                            sirenName: match.name,
                            isBlocked: match.isBlocked,
                            participants_exists: match.participants_exists,
                            participants_exists_message:
                              match.participants_exists_message,
                            isRegistered: true,
                            isSelected: false,
                          };
                        }
                        return null;
                      })
                      .filter(Boolean);

                    Logger.log(registeredContacts);
                    setContacts(registeredContacts);
                  })

                  .catch((e) => console.log(e));
              } else {
                Alert.alert(
                  "Permission Needed",
                  "Please enable contacts permission in Settings to continue.",
                  [
                    {
                      text: "Cancel",
                      style: "cancel",
                      onPress: () => navigation.goBack(),
                    },
                    {
                      text: "Open Settings",
                      onPress: () => Linking.openSettings(),
                    },
                  ]
                );
              }
            })

            .catch((error) => {
              console.error("Permission error: ", error);
              Alert.alert(
                "Permission Needed",
                "Please enable contacts permission in Settings to continue.",
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Open Settings",
                    onPress: () => Linking.openSettings(),
                  },
                ]
              );
            });
        } else {
          Contacts.getAll()
            .then((allContacts) => {
              const cleaned = allContacts.map((c) => {
                const best = getBestNumber(c.phoneNumbers);
                const { countryCode, number } = splitNumber(best);

                return {
                  id: c.recordID,
                  name: c.givenName,
                  countryCode,
                  number,
                  thumbnailPath: c.thumbnailPath,
                  isSelected: false,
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
              const userMap = new Map<string, BackendUser>(
                res?.data?.list?.map((u: any) => [u.phoneNumber, u])
              );

              const registeredContacts = sorted
                .map((c: any) => {
                  const match = userMap.get(c.number);
                  if (match) {
                    return {
                      ...c,
                      userId: match._id,
                      sirenName: match.name,
                      isBlocked: match.isBlocked,
                      participants_exists: match.participants_exists,
                      participants_exists_message:
                        match.participants_exists_message,
                      isRegistered: true,
                      isSelected: false,
                      image: match.image,
                    };
                  }
                  return null;
                })
                .filter(Boolean);

              Logger.log(registeredContacts);
              setContacts(registeredContacts);
            })
            .catch((e) => {
              console.log(e);
              Alert.alert(
                "Permission Needed",
                "Please enable contacts permission in Settings to continue.",
                [
                  { text: "Cancel", style: "cancel" },
                  {
                    text: "Open Settings",
                    onPress: () => Linking.openSettings(),
                  },
                ]
              );
            });
        }
        // const result = res?.data?.list.map((item: any) => {
        //   return {
        //     ...item,
        //     isSelected: false,
        //   };
        // });
        // setAppUsers(res?.data?.list);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };
  const _selectContact = (item: any) => {
    Logger.log("item", item);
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
    const isBlocked = item.isBlocked;
    return isBlocked
      ? null
      : item.isRegistered && (
          <TouchableOpacity
            onPress={() => _selectContact(item)}
            style={[
              styles.contactItem,
              {
                opacity:
                  route?.params?.fromGroup && item.participants_exists
                    ? 0.5
                    : 1,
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

  const generateLocalId = () =>
    `${Date.now()}-${Math.floor(Math.random() * 100000)}`;

  const _addParticipants = async () => {
    const res = await NetworkManager?.networkManagerInstance?.get(
      UTC_NOW,
      undefined,
      false
    );
    const serverTime = res?.utc;
    Logger.log("UTC_NOW", serverTime);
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
        const chatRoom = getChatRoomById(realm, roomId);
        contacts.forEach((element: any) => {
          if (!element.isSelected) return;
          const localId = generateLocalId();
          const newMessage = {
            localId: localId,
            roomId: roomId,
            sender_name: user?.name,
            roomName: "",
            senderId: user?._id,
            message: "Added the room",
            addedTo_name: element?.name,
            messageType: "added", // text,image,video,voice, doc, sticker
            send_timeStamp: serverTime, // In seconds
            seen_details: [],
          };
          upsertMessage(realm, newMessage);
          const currentUnread =
            chatRoom?.roomDetails?.message_details?.unRead_count || 0;
          updateChatRoomMessage(realm, roomId, {
            lastMessageTime: serverTime,
            senderId: user?._id,
            message: "Added the room",
            sender_phoneNumber: "",
            messageType: "added",
            unRead_count: 0,
            senderName: user?.name || "",
            actionName: element.name,
          });
        });

        navigation.goBack();
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  const normalize = (s: string) => s?.replace(/\s+/g, "").toLowerCase(); // remove all spaces, lowercase

  const _searchContact = (text: string) => {
    if (text == "") {
      _getContactList();
    } else {
      const filteredContacts = contacts.filter((contact: any) => {
        return normalize(contact?.name)?.includes(normalize(text));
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
        <HomerSearchBar onChangeText={(text: string) => _searchContact(text)} />
      </AppView>
      <AppList
        data={contacts}
        ItemSeparatorComponent={() => <AppView style={{ height: 10 }} />}
        contentContainerStyle={{
          marginTop: 20,
          marginHorizontal: 15,
          paddingBottom: 90,
        }}
        renderItem={_renderItem}
      />

      {contacts.filter((item: any) => item.isSelected).length > 0 && (
        <AppView style={styles.selectedContactsContainer}>
          {route?.params?.fromGroup ? (
            <AppButton
              text="Add"
              style={{ marginBottom: 20 }}
              onPress={() => {
                _addParticipants();
              }}
            />
          ) : (
            <TouchableOpacity
              activeOpacity={0.8}
              style={[
                styles.continueButton,
                { backgroundColor: theme.themeColor },
              ]}
              onPress={() => {
                navigation.navigate(RouteNames.newGroup, {
                  selectedContacts: contacts.filter(
                    (item: any) => item.isSelected
                  ),
                });
              }}
            >
              <AppText style={{ ...apptheme.h12, color: theme.white }}>
                {"Continue"}
              </AppText>
              <Arrow />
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
    marginBottom: 10,
  },
  selectedContactItem: {
    alignItems: "center",
    // marginRight: 12,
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
    flexDirection: "row",
    justifyContent: "space-around",
    borderRadius: 17,
    position: "absolute",
    bottom: phoneWidth * 0.3,

    width: 104,
    height: 34,
    backgroundColor: "red",
    alignSelf: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: {
      width: 1,
      height: 1,
    },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 2,
  },
});
