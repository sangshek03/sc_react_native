import {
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
import People from "../../../res/assets/svg/people.svg";
import Threedot from "../../../res/assets/svg/threedot.svg";
import NetworkManager from "../../../res/Network/NetworkManager";
import {
  ASSET_URL,
  EXIT_GROUP,
  MEDIA_LIST,
  PARTICIPANT_LIST,
  REMOVE_PARTICIPANT,
  ROOM_DETAILS,
  UTC_NOW,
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
import ChatMedia from "../../../res/components/ChatMedia";
import Line from "../../../res/assets/svg/Line.svg";
import { reset } from "../../../res/navigation/rootNavigation";
import { useImagePreview } from "../../../res/HOC/withImagePreview";
import { useRealm } from "@realm/react";
import {
  deleteChatRoom,
  getChatRoomById,
  getDownloadedMediaMessages,
  updateChatRoomMessage,
} from "../../realm/chatRoomUtils";
import { upsertMessage } from "../../realm/saveToRealm";
import Contacts from "react-native-contacts";
import { getData } from "../../utils/storage";
import useNetworkStatus from "../../../res/hooks/useNetworkStatus";
const GroupDetails = ({ navigation, route }: any) => {
  Logger.log("route", route);
  const theme = useContext(ThemeContext);
  const { user, chatMediaList, setChatMediaList } = useStore();
  const { groupId } = route?.params;
  const { groupName, image, _id, participant_list } =
    route?.params?.roomDetails;
  const [groupDetails, setGroupDetails] = useState<any>({});
  const [participantList, setParticipantList] = useState<any>(participant_list);
  const [participantId, setParticipantId] = useState<any>("");
  const [participantName, setParticipantName] = useState<any>("");
  const [participantPhoneNumber, setParticipantPhoneNumber] = useState("");
  const bottomSheetRef = useRef<BottomModalMethods>(null);
  const exitGroupBottomSheetRef = useRef<BottomModalMethods>(null);
  const [toolTipVisible, setToolTipVisible] = React.useState(false);
  const { showImagePreview } = useImagePreview();
  const realm = useRealm();
  const [displayName, setDisplayName] = useState("");
  const isConnected = useNetworkStatus();

  useFocusEffect(
    React.useCallback(() => {
      setGroupDetails({});
      _getGroupDetails(groupId);
      _getMediaListFromRealm();
    }, [])
  );

  useEffect(() => {
    !isConnected && _getStoreParticipantList();
  }, [isConnected]);
  const _getStoreParticipantList = async () => {
    const participantList = await getData("participantList");
    Logger.log("participantList", participantList);
    if (participantList) {
      setParticipantList(participantList);
    }
  };
  const _getMediaListFromRealm = () => {
    try {
      if (realm && groupId) {
        const mediaMessages = getDownloadedMediaMessages(realm, groupId);
        setChatMediaList(mediaMessages);
        Logger.log(
          `Loaded ${mediaMessages.length} downloaded media messages from Realm for group ${groupId}`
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
        `${MEDIA_LIST}/${groupId}`,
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
        _getParticipantList(res?.data?.uniqueId);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };
  const nameCache = useRef<Record<string, string>>({});

  const _getContactName = async (phoneNumber: string) => {
    const status = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.READ_CONTACTS
    );
    if (status) {
      const results = await Contacts.getContactsByPhoneNumber(phoneNumber);

      const found = results?.[0]?.displayName ?? phoneNumber;
      nameCache.current[phoneNumber] = found;
      setDisplayName(nameCache.current[phoneNumber]);
      return found;
    }
    return phoneNumber;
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
        const updatedList = await Promise.all(
          res?.data?.participant_list?.map(async (item: any) => {
            const phone = item.participant_details.phoneNumber;
            const displayName = await _getContactName(phone);
            return {
              ...item,
              participant_details: {
                ...item.participant_details,
                name: displayName, // overwrite with local contact name
              },
            };
          })
        );
        setParticipantList(updatedList);
        // const result = await res?.data?.participant_list.map(
        //   async (item: any) => {
        //     _getContactName(item.participant_details.phoneNumber);
        //     return {
        //       ...item,
        //       participant_details: {
        //         ...item.participant_details,
        //         name: displayName,
        //       },
        //     };
        //   }
        // );
        // Logger.log("result", result);
        //setParticipantList(res?.data?.participant_list);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };
  const generateLocalId = () =>
    `${Date.now()}-${Math.floor(Math.random() * 100000)}`;
  const _removeParticipant = async () => {
    const res = await NetworkManager?.networkManagerInstance?.get(
      UTC_NOW,
      undefined,
      false
    );
    const serverTime = res?.utc;
    Logger.log("UTC_NOW", serverTime);
    const localId = generateLocalId();
    const newMessage = {
      localId: localId,
      roomId: groupId,
      sender_name: user?.name,
      roomName: "",

      senderId: user?._id,
      message: "Removed the room",
      addedTo_name: participantName,
      sender_phoneNumber: participantPhoneNumber,
      messageType: "removed", // text,image,video,voice, doc, sticker
      send_timeStamp: serverTime, // In seconds
      seen_details: [],
    };
    upsertMessage(realm, newMessage);
    const chatRoom = getChatRoomById(realm, groupId);

    const currentUnread =
      chatRoom?.roomDetails?.message_details?.unRead_count || 0;
    updateChatRoomMessage(realm, groupId, {
      lastMessageTime: serverTime,
      senderId: user?._id,
      message: "Removed the room",
      messageType: "removed",
      unRead_count: 0,
      sender_phoneNumber: participantPhoneNumber,
      senderName: user?.name || "",
      actionName: participantName,
    });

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
        deleteChatRoom(realm, String(groupDetails?.uniqueId));
        reset(RouteNames.bottomTab);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  return (
    <AppSafeArea style={{ flex: 1, backgroundColor: "#FCFBFF" }}>
      <ScrollView
        bounces={false}
        style={{ backgroundColor: theme.white }}
        contentContainerStyle={{ paddingBottom: 50 }}
        showsVerticalScrollIndicator={false}
      >
        <AppView style={{ backgroundColor: "#FCFBFF" }}>
          <AppView isRow style={styles.content}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Chatback />
            </TouchableOpacity>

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
          {groupDetails?.image ? (
            <TouchableOpacity
              onPress={() =>
                showImagePreview(`${ASSET_URL}${groupDetails?.image}`)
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
                  uri: `${ASSET_URL}${groupDetails?.image}`,
                }}
              />
            </TouchableOpacity>
          ) : (
            <AppView style={styles.selectedContactCircle}>
              <People width={46} height={46} />
            </AppView>
          )}
          <AppText
            style={{
              ...apptheme.h20_500,
              color: theme.primaryBlack,
              alignSelf: "center",
              paddingTop: 10,
              textAlign: "center",
            }}
          >
            {groupDetails?.groupName}
          </AppText>
          <AppText
            style={{
              ...apptheme.h16_400,
              color: theme.color89,
              alignSelf: "center",
              paddingBottom: 10,
            }}
          >
            {"Group • "}
            <AppText style={{ ...apptheme.h16_400, color: theme.color89 }}>{`${
              participantList?.length + 1
            } members`}</AppText>
          </AppText>
        </AppView>
        {chatMediaList?.length > 0 && (
          <ChatMedia
            roomId={groupId}
            isGroup={true}
            name={groupDetails?.groupName}
          />
        )}
        <AppView
          style={{
            width: phoneWidth - 30,
            alignSelf: "center",
            borderWidth: 0.6,
            borderColor: theme.colorF1,
            marginTop: 20,
            marginBottom: 20,
          }}
        />
        <AppText style={{ marginLeft: 16, color: theme.color89 }}>{`${
          participantList?.length + 1
        } members`}</AppText>
        <AppView style={{}}>
          <AppView
            isRow
            style={{
              margin: 10,
              alignItems: "center",
            }}
          >
            {user?.image ? (
              <TouchableOpacity
                onPress={() => showImagePreview(`${ASSET_URL}${user?.image}`)}
              >
                <AppFastImage
                  style={{
                    marginLeft: 8,
                    width: 46,
                    height: 46,
                    borderRadius: 100,
                  }}
                  source={{
                    uri: `${ASSET_URL}${user?.image}`,
                  }}
                />
              </TouchableOpacity>
            ) : (
              <AppView
                style={{ ...styles.memberselectedContactCircle, marginLeft: 8 }}
              >
                <ContactIcon />
              </AppView>
            )}
            <AppView style={{ marginLeft: 16 }}>
              {/* <AppText style={{}}>{user?.name}</AppText> */}
              <AppText style={{ color: theme.primaryBlack }}>{"You"}</AppText>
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
          <Line style={{ alignSelf: "center", marginTop: 10 }} />
          {participantList?.map((item: any, index: number) => {
            //_getContactName(item.participant_details.phoneNumber);
            return (
              <AppView style={{}} key={index}>
                <AppView isRow style={{ margin: 16, alignItems: "center" }}>
                  {item.participant_details?.image ? (
                    <TouchableOpacity
                      onPress={() =>
                        showImagePreview(
                          `${ASSET_URL}${item.participant_details?.image}`
                        )
                      }
                    >
                      <AppFastImage
                        style={{ width: 46, height: 46, borderRadius: 100 }}
                        source={{
                          uri: `${ASSET_URL}${item.participant_details?.image}`,
                        }}
                      />
                    </TouchableOpacity>
                  ) : (
                    <AppView style={styles.memberselectedContactCircle}>
                      <ContactIcon />
                    </AppView>
                  )}
                  <AppText style={{ marginLeft: 15 }}>
                    {item.participant_details?.name}
                  </AppText>
                  {groupDetails?.created_by ==
                    item?.participant_details?._id && (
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
                        Logger.log("item", item);
                        setParticipantName(item.participant_details?.name);
                        setParticipantPhoneNumber(
                          item.participant_details?.countryCode +
                            item.participant_details?.phoneNumber
                        );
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
                {index != participantList?.length - 1 && (
                  <Line style={{ alignSelf: "center" }} />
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
    alignSelf: "center",
    width: 94,
    height: 94,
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
    //position: "absolute",
    bottom: 40,
    marginLeft: 20,
  },
});
