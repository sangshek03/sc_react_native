import React, { useContext, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  Pressable,
  TouchableWithoutFeedback,
  ScrollView,
} from "react-native";
import Skeleton from "react-native-reanimated-skeleton";
import {
  AppBackgroundImage,
  AppSafeArea,
  AppText,
  AppView,
  BottomSheet,
} from "../../../res/components/commonComponents";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import useStore from "../../zustand/store";
import ChatListScreen from "./ChatListScreen";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { apptheme } from "../../../res/Theme/theme";
import Notification from "../../../res/assets/svg/notification.svg";
import { isAndroid, Logger, phoeHeight, phoneWidth } from "../../../res/Helper";
import { homeBG, searchbarBG } from "../../../res/assets/Assets";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Search from "../../../res/assets/svg/search.svg";
import HomerSearchBar from "../../../res/components/HomerSearchBar";
import CustomTopTabView from "../../../res/navigation/customTabBar";
import Utility, {
  deleteHiAstroFolders,
  saveMasterKey,
  unhideHiAstroFolders,
} from "../../utils/Utility";
import NetworkManager from "../../../res/Network/NetworkManager";
import {
  CONTACTLIST,
  UNREAD_NOTIFICATION_COUNT,
} from "../../../res/Network/URL";
import NewMessageIcon from "../../../res/assets/svg/newmessage.svg";
import StartContact from "../../../res/assets/svg/startcontact.svg";
import InviteVia from "../../../res/assets/svg/invitevia.svg";
import SheetLine from "../../../res/assets/svg/sheetLine.svg";
import { RouteNames } from "../../../res/navigation/routenames";
import ThreeDot from "../../../res/assets/svg/threedot.svg";
import Tooltip, { Placement } from "react-native-tooltip-2";
import Feed from "./Feed";
import ChatBox from "../../../res/assets/svg/chatbox.svg";
import { useAppVisibility } from "../../../res/hooks/useAppVisibility";
import { useBottomTabBarHeight } from "@react-navigation/bottom-tabs";
import Line from "../../../res/assets/svg/Line.svg";
import Group from "./Group";

const HomeScreen: React.FC = ({ navigation }: any) => {
  //const navigation = useNavigation();
  const {
    isLoading,
    setLoading,
    setAllChat,
    allchat,
    user,
    setSearchValue,

    clearAllChat,
    clearGroupList,
    tabIndex,
  } = useStore();
  const theme = useContext(ThemeContext);
  const { t } = useTranslation();
  const [bottomSheetVisible, setBottomSheetVisible] = React.useState(false);
  const [toolTipVisible, setToolTipVisible] = React.useState(false);
  const [searchText, setSearchText] = React.useState("");
  const { isForeground } = useAppVisibility();
  const [showMenuPopup, setMenuPopUp] = useState(false);
  const [unreadNotificationCount, setUnreadNotificationCount] =
    React.useState(0);
  useFocusEffect(
    React.useCallback(() => {
      saveMasterKey();
      _getUnreadNotificationCount();
      if (user?.loginKey == 2) {
        clearAllChat();
        clearGroupList();
      }
      if (isForeground) {
        setSearchText("");
      }
    }, [isForeground])
  );

  useEffect(() => {
    setTimeout(() => {
      setLoading(false);
    }, 1000);
  }, []);

  const debouncedSearch = useRef(
    Utility.debounce((text: string) => {
      setSearchText(text);
      setSearchValue(text);
    }, 350)
  ).current;

  const _getUnreadNotificationCount = async () => {
    const response = await NetworkManager.networkManagerInstance?.get(
      UNREAD_NOTIFICATION_COUNT
    );
    Logger.log("unread notification count response", response);
    if (response?.code == 200) {
      setUnreadNotificationCount(response?.data?.un_read_count);
    }
  };

  return (
    <TouchableWithoutFeedback
      style={{ flex: 1, backgroundColor: theme.white }}
      onPress={() => setMenuPopUp(false)}
    >
      <ImageBackground
        source={homeBG}
        style={{
          width: phoneWidth,
          height: phoeHeight,
          backgroundColor: theme.white,
          right: 0,
        }}
      >
        <AppView
          isRow
          style={{
            marginHorizontal: 15,
            marginTop: useSafeAreaInsets().top + (isAndroid ? 20 : 15),
            justifyContent: "space-between",
          }}
        >
          <AppText style={{ ...apptheme.h24_600, color: theme.themeColor }}>
            {t("hiastro")}
          </AppText>
          <AppView isRow>
            <TouchableOpacity
              onPress={() => navigation.navigate(RouteNames.notification)}
            >
              <Notification />
              {unreadNotificationCount > 0 &&
                (unreadNotificationCount > 99 ? (
                  <AppView
                    style={{
                      position: "absolute",
                      top: 0,
                      right: 5,
                      backgroundColor: "red",
                      borderRadius: 100,
                      width: 8,
                      height: 8,
                    }}
                  />
                ) : (
                  <AppView
                    style={{
                      position: "absolute",
                      top: -5,
                      right: -5,
                      backgroundColor: "red",
                      borderRadius: 100,
                      width: 20,
                      height: 20,
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    <AppText style={{ ...apptheme.h12_600, color: "white" }}>
                      {unreadNotificationCount}
                    </AppText>
                  </AppView>
                ))}
            </TouchableOpacity>
            <Pressable
              style={{}}
              onPress={() => {
                setMenuPopUp(!showMenuPopup);
              }}
            >
              <ThreeDot style={{ marginLeft: 10 }} />
            </Pressable>
            {/* {tabIndex == 1 && (
              <Tooltip
                isVisible={toolTipVisible}
                contentStyle={{ width: 156, borderRadius: 5 }}
                content={
                  <TouchableOpacity
                    onPress={() => {
                      navigation.navigate(RouteNames.createGroup);
                      setToolTipVisible(false);
                    }}
                  >
                    <AppText>{"Create New Group"}</AppText>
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
                  <ThreeDot style={{ marginLeft: 10 }} />
                </Pressable>
              </Tooltip>
            )} */}
          </AppView>
        </AppView>
        <HomerSearchBar
          onChangeText={(text: string) => {
            Logger.log("text", text);
            debouncedSearch(text);
          }}
        />
        {/* <CustomTopTabView
          navigation={navigation}
          chatData={allchat}
          searchValue={searchText}
        /> */}
        <ScrollView>
          <ChatListScreen tabIndex={0} navigation={navigation} />
          <Group />
          <Feed />
        </ScrollView>

        {!showMenuPopup ? null : (
          <AppView style={styles.menuContainer}>
            <TouchableOpacity
              onPress={() => {
                setMenuPopUp(false);
                navigation.navigate(RouteNames.createGroup);
              }}
            >
              <View>
                <AppText
                  style={{ marginLeft: 10, marginBottom: 10, marginTop: 10 }}
                >
                  Create New Group
                </AppText>
                <Line style={{ width: 140, alignSelf: "center", right: 10 }} />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setMenuPopUp(false);
                navigation.navigate(RouteNames.plan);
              }}
            >
              <View>
                <AppText
                  style={{ marginLeft: 10, marginBottom: 10, marginTop: 10 }}
                >
                  Plan
                </AppText>
                <Line style={{ right: 10, width: 140, alignSelf: "center" }} />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setMenuPopUp(false);
                navigation.navigate(RouteNames.setting);
              }}
            >
              <View>
                <AppText
                  style={{ marginLeft: 10, marginBottom: 10, marginTop: 10 }}
                >
                  Setting
                </AppText>
                <Line style={{ alignSelf: "center", right: 85, width: 140 }} />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setMenuPopUp(false);
                navigation.navigate(RouteNames.profile);
              }}
            >
              <AppText
                style={{ marginLeft: 10, marginBottom: 10, marginTop: 10 }}
              >
                Profile
              </AppText>
            </TouchableOpacity>
          </AppView>
        )}

        {user && user?.loginKey == 2 ? null : (
          <AppView
            style={{
              position: "absolute",
              bottom: 20,
              right: 20,
              //left: 0,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            {tabIndex == 1 ? null : (
              <TouchableOpacity
                activeOpacity={0.5}
                onPress={() => navigation.navigate(RouteNames.contact)}
                style={[styles.chatBox, { backgroundColor: theme.themeColor }]}
              >
                <ChatBox />
              </TouchableOpacity>
            )}
          </AppView>
        )}
        <BottomSheet
          visible={bottomSheetVisible}
          onClose={() => setBottomSheetVisible(false)}
          children={
            <AppView style={{}}>
              <SheetLine style={{ alignSelf: "center" }} />
              <AppText style={{ ...apptheme.h18, marginTop: 20 }}>
                {"Select Contact"}
              </AppText>
              <AppView
                isRow
                style={{
                  marginTop: 20,
                  alignItems: "center",
                  justifyContent: "center",
                  paddingBottom: 20,
                }}
              >
                <TouchableOpacity
                  onPress={() => {
                    setBottomSheetVisible(false);
                    navigation.navigate(RouteNames.contact);
                  }}
                >
                  <StartContact />
                </TouchableOpacity>
                <TouchableOpacity style={{ marginLeft: 20 }}>
                  <InviteVia />
                </TouchableOpacity>
              </AppView>
            </AppView>
          }
        />
      </ImageBackground>
    </TouchableWithoutFeedback>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  text: {
    fontSize: 24,
    fontWeight: "bold",
  },
  chatBox: {
    width: 50,
    height: 50,
    borderRadius: 100,

    justifyContent: "center",
    alignItems: "center",
  },
  menuContainer: {
    position: "absolute",
    // height: 200,
    width: 160,
    backgroundColor: "white",
    alignItems: "flex-start",
    right: 15,
    top: 70,
    padding: 10,
    borderRadius: 16,
    shadowColor: "black",
    shadowRadius: 16,
    shadowOpacity: 0.1,
    shadowOffset: { height: 10, width: 10 },
    elevation: 16,
  },
});

export default HomeScreen;
