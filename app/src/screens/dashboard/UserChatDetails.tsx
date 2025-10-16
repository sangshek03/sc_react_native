import {
  Image,
  PermissionsAndroid,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import React, { cache, useContext, useRef } from "react";
import {
  AppFastImage,
  AppImage,
  AppSafeArea,
  AppText,
  AppView,
} from "../../../res/components/commonComponents";
import Chatback from "../../../res/assets/svg/chatback.svg";
import ContactIcon from "../../../res/assets/svg/contactpic.svg";
import Threedot from "../../../res/assets/svg/threedot.svg";
import NetworkManager from "../../../res/Network/NetworkManager";
import {
  ASSET_URL,
  BLOCK_UNBLOCK,
  EXIT_GROUP,
  MEDIA_LIST,
  PARTICIPANT_LIST,
  REMOVE_PARTICIPANT,
  ROOM_DETAILS,
} from "../../../res/Network/URL";
import { isAndroid, isIOS, Logger, phoneWidth } from "../../../res/Helper";
import { useEffect, useState } from "react";
import { apptheme } from "../../../res/Theme/theme";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import useStore from "../../zustand/store";
import {
  BottomModal,
  BottomModalMethods,
} from "../../../res/components/BottomSheet";
import ConfirmBottomSheet from "../../../res/components/ConfirmBottomSheet";
import Tooltip, { Placement } from "react-native-tooltip-2";
import { RouteNames } from "../../../res/navigation/routenames";
import { useFocusEffect } from "@react-navigation/native";
import FastImage from "react-native-fast-image";
import NoMedia from "../../../res/components/NoMedia";
import ChatMedia from "../../../res/components/ChatMedia";
import {
  addQueryParamsToUrl,
  requestContactsPermission,
} from "../../utils/Utility";
import { useRealm } from "@realm/react";
import { getDownloadedMediaMessages } from "../../realm/chatRoomUtils";
import { useImagePreview } from "../../../res/HOC/withImagePreview";
import Contacts from "react-native-contacts";
import { check, PERMISSIONS } from "react-native-permissions";
const UserChatDetails = ({ navigation, route }: any) => {
  Logger.log("route", route);
  const theme = useContext(ThemeContext);
  const { user, setChatMediaList, chatMediaList, setIsBlocked, isBlocked } =
    useStore();
  const roomId = route?.params?.groupId;
  const { image, name, phoneNumber, countryCode, _id } =
    route?.params?.roomDetails;
  const [groupDetails, setGroupDetails] = useState<any>({});
  const [participantList, setParticipantList] = useState<any>([]);
  const [participantId, setParticipantId] = useState<any>("");
  const bottomSheetRef = useRef<BottomModalMethods>(null);
  const exitGroupBottomSheetRef = useRef<BottomModalMethods>(null);
  const [toolTipVisible, setToolTipVisible] = React.useState(false);
  const [userDetails, setUserDetails] = useState<any>({});
  const realm = useRealm();
  const { showImagePreview } = useImagePreview();

  useFocusEffect(
    React.useCallback(() => {
      getContactName();
      setGroupDetails({});
      _getMediaListFromRealm();
      _getGroupDetails(roomId);
    }, [])
  );

  const getContactName = async () => {
    if (isAndroid) {
      const status = await PermissionsAndroid.check(
        PermissionsAndroid.PERMISSIONS.READ_CONTACTS
      );
      if (status) {
        _getContactName(phoneNumber);
      }
    } else {
      const status = await check(PERMISSIONS.IOS.CONTACTS);
      if (status) {
        _getContactName(phoneNumber);
      }
    }
  };

  const [contactName, setContactName] = useState("");
  const _getContactName = async (phoneNumber: string) => {
    const key = phoneNumber.replace("+91", "");
    const results = await Contacts.getContactsByPhoneNumber(key);
    Logger.log("results", results);
    const found = isIOS
      ? results?.[0]?.givenName
        ? results?.[0]?.givenName
        : key
      : results?.[0]?.displayName ?? key;
    setContactName(found);
    Logger.log("found", found);
    return found;
  };

  const _getMediaListFromRealm = () => {
    try {
      if (realm && roomId) {
        const mediaMessages = getDownloadedMediaMessages(realm, roomId);
        setChatMediaList(mediaMessages);
        Logger.log(
          `Loaded ${mediaMessages.length} downloaded media messages from Realm for user chat ${roomId}`
        );
      }
    } catch (error) {
      Logger.log("Error loading media from Realm:", error);
      setChatMediaList([]);
    }
  };

  const _getMediaList = async () => {
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        `${MEDIA_LIST}/${roomId}`,
        undefined,
        false
      );
      Logger.log("media list response", res);
      if (res != undefined) {
        setChatMediaList(res?.data?.media_list);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };
  const _getGroupDetails = async (roomId: string) => {
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        `${ROOM_DETAILS}/${roomId}`,
        undefined,
        false
      );
      Logger.log("group details response", res);
      if (res != undefined) {
        setGroupDetails(res?.data);
        setUserDetails(res?.user_details);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  return (
    <AppSafeArea style={{ flex: 1, backgroundColor: "#FCFBFF" }}>
      <ScrollView
        style={{ backgroundColor: theme.white }}
        bounces={false}
        showsVerticalScrollIndicator={false}
      >
        <AppView style={{ backgroundColor: "#FCFBFF" }}>
          <AppView isRow style={styles.content}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Chatback />
            </TouchableOpacity>
          </AppView>
          {image ? (
            <TouchableOpacity
              onPress={() =>
                showImagePreview(
                  image?.startsWith("/")
                    ? `${ASSET_URL}${image}`
                    : `${ASSET_URL}/${image}`
                )
              }
            >
              <AppFastImage
                style={{
                  alignSelf: "center",
                  width: 94,
                  height: 94,
                  borderRadius: 100,
                }}
                source={{
                  cache: FastImage.cacheControl.web,
                  uri: image?.startsWith("/")
                    ? `${ASSET_URL}${image}`
                    : `${ASSET_URL}/${image}`,
                }}
              />
            </TouchableOpacity>
          ) : (
            <AppView style={styles.selectedContactCircle}>
              <ContactIcon width={46} height={46} />
            </AppView>
          )}
          {contactName && (
            <AppText
              style={{
                ...apptheme.h18,
                alignSelf: "center",
                paddingTop: 16,
              }}
            >
              {contactName}
            </AppText>
          )}
          <AppText
            style={{
              ...apptheme.h16_500,
              color: contactName ? theme.color89 : theme.primaryBlack,
              alignSelf: "center",
              paddingBottom: 16,
              paddingTop: contactName ? 0 : 16,
            }}
          >
            {`${
              phoneNumber.startsWith("+")
                ? phoneNumber
                : countryCode + `${phoneNumber}`
            }`}
          </AppText>
        </AppView>

        <ChatMedia roomId={roomId} name={name} isGroup={false} />
      </ScrollView>

      <ConfirmBottomSheet
        ref={bottomSheetRef}
        onYes={() => {}}
        onNo={() => {}}
      />
    </AppSafeArea>
  );
};

export default UserChatDetails;

const styles = StyleSheet.create({
  content: {
    marginHorizontal: 16,
    marginTop: 20,
    justifyContent: "space-between",
    //alignItems: "center",
  },
  selectedContactCircle: {
    width: 94,
    height: 94,
    borderRadius: 100,
    alignSelf: "center",

    backgroundColor: "#FFE9DE",
    alignItems: "center",
    justifyContent: "center",
  },
  memberselectedContactCircle: {
    width: 46,
    height: 46,
    borderRadius: 100,

    backgroundColor: "#FFE9DE",
    alignItems: "center",
    justifyContent: "center",
  },
  admin: {
    marginLeft: "auto",
    padding: 5,
    borderRadius: 5,
  },
  yesContainer: {
    alignSelf: "center",
    width: phoneWidth - 40,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 5,
    backgroundColor: "#FFCDD2",
  },
  noContainer: {
    marginTop: 20,
    alignSelf: "center",
    width: phoneWidth - 40,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 5,
    borderWidth: 1,
  },
  exitGroup: {
    position: "absolute",
    bottom: 40,
    marginLeft: 20,
  },
});
