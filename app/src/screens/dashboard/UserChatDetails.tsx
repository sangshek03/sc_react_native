import {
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
  EXIT_GROUP,
  MEDIA_LIST,
  PARTICIPANT_LIST,
  REMOVE_PARTICIPANT,
  ROOM_DETAILS,
} from "../../../res/Network/URL";
import { isAndroid, Logger, phoneWidth } from "../../../res/Helper";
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

const UserChatDetails = ({ navigation, route }: any) => {
  Logger.log("route", route);
  const theme = useContext(ThemeContext);
  const { user } = useStore();
  const roomId = route?.params?.groupId;
  const { image, name, phoneNumber, countryCode } = route?.params?.roomDetails;
  const [groupDetails, setGroupDetails] = useState<any>({});
  const [participantList, setParticipantList] = useState<any>([]);
  const [participantId, setParticipantId] = useState<any>("");
  const bottomSheetRef = useRef<BottomModalMethods>(null);
  const exitGroupBottomSheetRef = useRef<BottomModalMethods>(null);
  const [toolTipVisible, setToolTipVisible] = React.useState(false);

  useFocusEffect(
    React.useCallback(() => {
      setGroupDetails({});
      _getMediaList(roomId);
      //_getGroupDetails(_id);
    }, [])
  );

  const _getMediaList = async (roomId: string) => {
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        `${MEDIA_LIST}/${roomId}`,
        undefined,
        false
      );
      Logger.log("media list response", res);
      if (res != undefined) {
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
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  const _exitGroup = async () => {
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        `${EXIT_GROUP}/${groupDetails?.uniqueId}`,
        undefined,
        true
      );
      Logger.log("exit group response", res);
      if (res != undefined) {
        navigation.navigate("tab");
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  return (
    <AppSafeArea style={{ flex: 1 }}>
      <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
        <AppView style={{ backgroundColor: theme.white }}>
          <AppView isRow style={styles.content}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Chatback />
            </TouchableOpacity>

            {image ? (
              <AppFastImage
                style={{ width: 90, height: 90, borderRadius: 100 }}
                source={{
                  cache: FastImage.cacheControl.web,
                  uri: image?.startsWith("/")
                    ? `${ASSET_URL}${image}`
                    : `${ASSET_URL}/${image}`,
                }}
              />
            ) : (
              <AppView style={styles.selectedContactCircle}>
                <ContactIcon width={46} height={46} />
              </AppView>
            )}
            <AppView>
              <Tooltip
                isVisible={toolTipVisible}
                contentStyle={{ borderRadius: 5 }}
                content={
                  <TouchableOpacity
                    onPress={() => {
                      setToolTipVisible(false);
                    }}
                  >
                    <AppText>{"Block"}</AppText>
                  </TouchableOpacity>
                }
                placement={Placement.BOTTOM}
                onClose={() => setToolTipVisible(false)}
              >
                <Pressable
                  style={{}}
                  onPress={() => {
                    setToolTipVisible(true);
                  }}
                >
                  <Threedot />
                </Pressable>
              </Tooltip>
            </AppView>
          </AppView>
          <AppText
            style={{ ...apptheme.h18, alignSelf: "center", paddingTop: 16 }}
          >
            {name}
          </AppText>
          <AppText
            style={{
              ...apptheme.h16_500,
              color: theme.color89,
              alignSelf: "center",
            }}
          >
            {`${countryCode} ${phoneNumber}`}
          </AppText>
        </AppView>
        <AppView
          style={{
            width: phoneWidth,
            borderWidth: 0.5,
            borderColor: theme.colorE0,
            marginTop: 20,
          }}
        />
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
    marginHorizontal: 15,
    marginTop: 20,
    justifyContent: "space-between",
    //alignItems: "center",
  },
  selectedContactCircle: {
    width: 90,
    height: 90,
    borderRadius: 100,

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
