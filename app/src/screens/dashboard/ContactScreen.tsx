import {
  Alert,
  AppState,
  Linking,
  PermissionsAndroid,
  StyleSheet,
  Text,
  View,
} from "react-native";
import React, { useContext, useEffect, useRef, useState } from "react";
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
import Utility, {
  addQueryParamsToUrl,
  requestContactsPermission,
} from "../../utils/Utility";
import Contacts from "react-native-contacts";
import { RouteNames } from "../../../res/navigation/routenames";
import HomerSearchBar from "../../../res/components/HomerSearchBar";
import { reset } from "../../../res/navigation/rootNavigation";
import { useChatRooms } from "../../hooks/useChatRooms";
import useStore from "../../zustand/store";
import {
  testRealmConnection,
  checkRoomExists,
  getAllRooms,
  checkOneOnOneRoomExists,
} from "../../realm/chatRoomUtils";
import { useRealm } from "@realm/react";
import { useFocusEffect } from "@react-navigation/native";
import { useAppVisibility } from "../../../res/hooks/useAppVisibility";

// Example usage in your component:
const ContactScreen = ({ navigation }: any) => {
  const realm = useRealm();
  const theme = useContext(ThemeContext);
  const [contacts, setContacts] = useState<any>([]);
  const { user } = useStore();
  const appState = useRef(AppState.currentState);

  const userId = user?._id; // Get this from your auth state
  const {
    chatRooms,
    loading,
    error,
    createOneOnOneRoom,
    createGroupRoom,
    updateMessage,
    updateUnread,
  } = useChatRooms(realm, userId);

  useEffect(() => {
    // First load when component mounts
    _getContactList();
  }, []);

  // useEffect(() => {
  //   const sub = AppState.addEventListener("change", (nextState) => {
  //     Logger.log("nextState", nextState);
  //     const prevState = appState.current;
  //     appState.current = nextState; // keep updated

  //     if (prevState.match(/inactive|background/) && nextState === "active") {
  //       Logger.log("Back from settings – refresh contacts");
  //       _getContactList();
  //     }
  //   });

  //   return () => {
  //     // 🧹 remove exactly the listener you added
  //     sub.remove();
  //   };
  // }, []); // <-- empty dependency array = add once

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
            //_getContactList();
            //navigation.goBack();
          }
        })
        .catch((error) => {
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
          //navigation.goBack();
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
          _createRoom(res?.userDetails, item);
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

  const _createRoom = async (userDetails: any, item: any) => {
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
          const updatedDetails = {
            ...userDetails, // copy all old fields
            name: item.name, // override only name
          };
          // handleContactPress(
          //   userDetails,
          //   response?.data?.uniqueId,
          //   response?.data?.chat_encryptedId,
          //   item
          // );
          navigation.replace(RouteNames.chatmessages, {
            chat_encryptedId: response?.data?.chat_encryptedId,
            roomId: response?.data?.uniqueId,
            participantDetails: updatedDetails,
            userId: response?.data?.created_by,
          });
        } else {
          const updatedDetails = {
            ...userDetails, // copy all old fields
            name: item.name, // override only name
          };
          // const existingRoom = checkOneOnOneRoomExists(
          //   realm,
          //   userId,
          //   userDetails._id
          // );
          // if (!existingRoom) {
          //   handleContactPress(
          //     userDetails,
          //     response?.data?.roomId,
          //     response?.data?.chat_encryptedId,
          //     item
          //   );
          // }

          navigation.replace(RouteNames.chatmessages, {
            chat_encryptedId: response?.data?.chat_encryptedId,
            roomId: response?.data?.roomId,
            participantDetails: updatedDetails,
            userId: response?.data?.created_by,
          });

          //Utility.sharedInstance.showToast(response?.message);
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

  const normalize = (s: string) => s?.replace(/\s+/g, "").toLowerCase(); // remove all spaces, lowercase

  const _searchContact = (text: string) => {
    if (text == "") {
      _getContactList();
    } else {
      const filteredContacts = contacts?.filter((contact: any) => {
        return normalize(contact?.name)?.includes(normalize(text));
      });
      setContacts(filteredContacts);
    }
  };

  // Example: Create a one-on-one chat room when user taps on a contact
  const handleContactPress = async (
    contact: any,
    roomId: any,
    chat_encryptedId: any,
    item: any
  ) => {
    Logger.log("contact", contact);

    if (!contact._id) {
      Logger.log("Error: Contact has no _id");
      return;
    }

    if (!userId) {
      Logger.log("Error: Current user has no _id");
      return;
    }

    const participantDetails = {
      _id: contact._id,
      name: item.name,
      countryCode: contact.countryCode,
      phoneNumber: contact.phoneNumber,
      onlineStatus: contact.onlineStatus, // Default to true
      isDelete: false,
      image: contact.image || "",
    };

    Logger.log("participantDetails", participantDetails);
    Logger.log("userId", userId);

    try {
      const room = await createOneOnOneRoom(
        realm,
        participantDetails,
        roomId,
        chat_encryptedId
      );
      Logger.log("room result:", room);

      if (room) {
        console.log("Created chat room:", room._id);
      } else {
        Logger.log("Room creation failed - room is null/undefined");
      }
    } catch (error) {
      Logger.log("Error in handleContactPress:", error);
    }
  };

  // Example: Update message when new message arrives
  const handleNewMessage = async (
    roomId: string,
    message: string,
    senderId: string,
    senderName: string
  ) => {
    await updateMessage(realm, roomId, {
      lastMessageTime: Math.floor(Date.now() / 1000),
      senderId: senderId,
      message: message,
      messageType: "text",
      unRead_count: 1,
      senderName: senderName,
      actionName: "",
    });
  };

  // Example: Mark messages as read
  const handleMarkAsRead = async (roomId: string) => {
    await updateUnread(realm, roomId, 0);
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
