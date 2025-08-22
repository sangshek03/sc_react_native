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

const GroupDetails = ({ navigation, route }: any) => {
  Logger.log("route", route);
  const theme = useContext(ThemeContext);
  const { user } = useStore();
  const { groupId } = route?.params;
  const { groupName, image, _id, participant_list } =
    route?.params?.roomDetails;
  const [groupDetails, setGroupDetails] = useState<any>({});
  const [participantList, setParticipantList] = useState<any>([]);
  const [participantId, setParticipantId] = useState<any>("");
  const bottomSheetRef = useRef<BottomModalMethods>(null);
  const exitGroupBottomSheetRef = useRef<BottomModalMethods>(null);
  const [toolTipVisible, setToolTipVisible] = React.useState(false);

  useFocusEffect(
    React.useCallback(() => {
      setGroupDetails({});
      _getGroupDetails(groupId);
    }, [])
  );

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
        _getParticipantList(res?.data?.uniqueId);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  const _getParticipantList = async (roomId: string) => {
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        `${PARTICIPANT_LIST}/${roomId}`,
        undefined,
        false
      );
      Logger.log("participant list response", res);
      if (res != undefined) {
        setParticipantList(res?.data?.participant_list);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  const _removeParticipant = async () => {
    const body = {
      groupId: groupDetails?.uniqueId,
      participantIds: [participantId],
    };
    try {
      const res = await NetworkManager.networkManagerInstance?.put(
        `${REMOVE_PARTICIPANT}`,
        body,
        true
      );
      Logger.log("remove participant response", res);
      if (res != undefined) {
        _getParticipantList(groupDetails?.uniqueId);
        bottomSheetRef.current?.close();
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

            {groupDetails?.image ? (
              <AppFastImage
                style={{ width: 90, height: 90, borderRadius: 100 }}
                source={{
                  cache: FastImage.cacheControl.web,
                  uri: `${ASSET_URL}${groupDetails?.image}`,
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
                      navigation.navigate(RouteNames.editGroup, {
                        roomDetails: groupDetails,
                      });
                      setToolTipVisible(false);
                    }}
                  >
                    <AppText>{"Edit Group"}</AppText>
                  </TouchableOpacity>
                }
                placement={Placement.BOTTOM}
                onClose={() => setToolTipVisible(false)}
              >
                <Pressable
                  style={{
                    marginRight: groupDetails?.created_by != user?._id ? 50 : 0,
                  }}
                  onPress={() => {
                    setToolTipVisible(true);
                  }}
                >
                  {groupDetails?.created_by == user?._id && <Threedot />}
                </Pressable>
              </Tooltip>
            </AppView>
          </AppView>
          <AppText
            style={{ ...apptheme.h18, alignSelf: "center", paddingTop: 16 }}
          >
            {groupDetails?.groupName}
          </AppText>
          <AppText style={{ alignSelf: "center", paddingTop: 16 }}>
            {"Group • "}
            <AppText>{`${participantList?.length + 1} members`}</AppText>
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
        <AppText style={{ padding: 20 }}>{"Members"}</AppText>
        <AppView style={{}}>
          <AppView
            isRow
            style={{
              margin: 10,
              alignItems: "center",
            }}
          >
            {user?.image ? (
              <AppFastImage
                style={{ width: 46, height: 46, borderRadius: 100 }}
                source={{
                  uri: `${ASSET_URL}${user?.image}`,
                }}
              />
            ) : (
              <AppView style={styles.memberselectedContactCircle}>
                <ContactIcon />
              </AppView>
            )}
            <AppView style={{ marginLeft: 15 }}>
              <AppText style={{}}>{user?.name}</AppText>
              <AppText style={{ color: theme.colorE0 }}>{"You"}</AppText>
            </AppView>
            {groupDetails?.created_by == user?._id && (
              <AppView
                style={{ ...styles.admin, backgroundColor: theme.themeColor }}
              >
                <AppText style={{ ...apptheme.h12, color: theme.white }}>
                  {"Group Admin"}
                </AppText>
              </AppView>
            )}
          </AppView>
          {participantList?.map((item: any, index: number) => {
            return (
              <AppView
                isRow
                key={index}
                style={{ margin: 10, alignItems: "center" }}
              >
                {item.participant_details?.image ? (
                  <AppFastImage
                    style={{ width: 46, height: 46, borderRadius: 100 }}
                    source={{
                      uri: `${ASSET_URL}${item.participant_details?.image}`,
                    }}
                  />
                ) : (
                  <AppView style={styles.memberselectedContactCircle}>
                    <ContactIcon />
                  </AppView>
                )}
                <AppText style={{ marginLeft: 15 }}>
                  {item.participant_details?.name}
                </AppText>
                {groupDetails?.created_by == item.participant_details?._id && (
                  <AppView
                    style={{
                      ...styles.admin,
                      backgroundColor: theme.themeColor,
                    }}
                  >
                    <AppText style={{ ...apptheme.h12, color: theme.white }}>
                      {"Group Admin"}
                    </AppText>
                  </AppView>
                )}
                {groupDetails?.created_by == user?._id && (
                  <TouchableOpacity
                    onPress={() => {
                      setParticipantId(item.participant_details?._id);
                      bottomSheetRef.current?.open();
                    }}
                    style={{ marginLeft: "auto" }}
                  >
                    <AppText
                      style={{
                        ...apptheme.h12,
                        color: "red",
                      }}
                    >
                      {"Remove"}
                    </AppText>
                  </TouchableOpacity>
                )}
              </AppView>
            );
          })}
        </AppView>
      </ScrollView>
      <TouchableOpacity
        onPress={() => exitGroupBottomSheetRef.current?.open()}
        style={styles.exitGroup}
      >
        <AppText style={{ ...apptheme.h16_500, color: "red" }}>
          {"Exit Group"}
        </AppText>
      </TouchableOpacity>
      <ConfirmBottomSheet
        ref={bottomSheetRef}
        onYes={() => {
          _removeParticipant();
        }}
        onNo={() => {}}
      />
      <ConfirmBottomSheet
        ref={exitGroupBottomSheetRef}
        onYes={() => {
          _exitGroup();
        }}
        onNo={() => {}}
      />
    </AppSafeArea>
  );
};

export default GroupDetails;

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
