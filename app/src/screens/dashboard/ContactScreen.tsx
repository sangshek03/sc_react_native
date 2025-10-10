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
  getChatRoomById,
} from "../../realm/chatRoomUtils";
import { useRealm } from "@realm/react";
import { useFocusEffect } from "@react-navigation/native";
import { useAppVisibility } from "../../../res/hooks/useAppVisibility";
import { saveData } from "../../utils/storage";

// Example usage in your component:
const ContactScreen = ({ navigation }: any) => {
  const realm = useRealm();
  const theme = useContext(ThemeContext);
  const [contacts, setContacts] = useState<any>([]);
  const [originalContacts, setOriginalContacts] = useState<any>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { user, setHasContactsPermission, setIsBlocked } = useStore();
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

  // Listen for app state changes to detect when user returns from settings
  useEffect(() => {
    const handleAppStateChange = (nextAppState: any) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === "active"
      ) {
        // App has come to the foreground, check if permission was granted
        _checkPermissionAndRefresh();
      }
      appState.current = nextAppState;
    };

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange
    );
    return () => subscription?.remove();
  }, []);

  // Refresh contacts when screen comes into focus
  useFocusEffect(
    React.useCallback(() => {
      _checkPermissionAndRefresh();
    }, [])
  );

  const _checkPermissionAndRefresh = async () => {
    if (isAndroid) {
      try {
        const granted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.READ_CONTACTS
        );
        if (granted) {
          saveData("hasContactsPermission", JSON.stringify(true));
          setHasContactsPermission(true);
          // Permission is granted, refresh the contact list
          Logger.log("Permission granted, refreshing contacts...");
          _getContactList();
        } else {
          setHasContactsPermission(false);
          saveData("hasContactsPermission", JSON.stringify(false));
          Logger.log("Permission still not granted");
        }
      } catch (error) {
        Logger.log("Error checking permission:", error);
      }
    } else {
      // For iOS, just refresh the contact list
      _getContactList();
    }
  };

  const _getContactList = async () => {
    setIsLoading(true);

    if (isAndroid) {
      PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.READ_CONTACTS)
        .then((res) => {
          if (res === PermissionsAndroid.RESULTS.GRANTED) {
            saveData("hasContactsPermission", JSON.stringify(true));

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
                setOriginalContacts(sorted);
                setIsLoading(false);
              })
              .catch((e) => {
                console.log(e);
                setIsLoading(false);
              });
          } else {
            setIsLoading(false);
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
          setIsLoading(false);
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
        });
    } else {
      Contacts.getAll()
        .then((allContacts) => {
          Logger.log("allContacts", allContacts);
          saveData("hasContactsPermission", JSON.stringify(true));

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
          setOriginalContacts(sorted);
          setIsLoading(false);
        })
        .catch((e) => {
          console.log(e);
          setIsLoading(false);
        });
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
          setIsBlocked(false);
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
          const chatRoom = getChatRoomById(realm, response?.data?.roomId);
          // Logger.log("existingRoom", existingRoom);
          Logger.log("chatRoom", chatRoom);
          if (chatRoom) {
            const roomDetails = chatRoom?.roomDetails;
            setIsBlocked(roomDetails?.participant_list[0]?.isBlocked);
          } else {
            setIsBlocked(false);
          }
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
    return item.number == user?.phoneNumber
      ? null
      : item?.name && (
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
        );
  };

  const normalize = (s: string) => s?.replace(/\s+/g, "").toLowerCase(); // remove all spaces, lowercase

  const _searchContact = (text: string) => {
    if (text == "") {
      // When search is cleared, show all original contacts
      setContacts(originalContacts);
    } else {
      // Filter from original contacts, not the current filtered contacts
      const filteredContacts = originalContacts?.filter((contact: any) => {
        const normalizedText = normalize(text);
        const normalizedName = normalize(contact?.name);
        const fullPhoneNumber = `${contact?.countryCode}${contact?.number}`;
        const normalizedPhoneNumber = normalize(fullPhoneNumber);

        return (
          normalizedName?.includes(normalizedText) ||
          normalizedPhoneNumber?.includes(normalizedText)
        );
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
      {isLoading ? (
        <AppView
          style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
        >
          <AppText style={{ ...apptheme.h16, color: theme.primaryBlack }}>
            Loading contacts...
          </AppText>
        </AppView>
      ) : (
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
      )}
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
