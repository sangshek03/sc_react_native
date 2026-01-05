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
  RefreshControl,
  AppState,
  PermissionsAndroid,
} from "react-native";
import Skeleton from "react-native-reanimated-skeleton";
import {
  AppBackgroundImage,
  AppPopUp,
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
import {
  isAndroid,
  isIOS,
  Logger,
  phoeHeight,
  phoneWidth,
} from "../../../res/Helper";
import { homeBG, searchbarBG } from "../../../res/assets/Assets";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Search from "../../../res/assets/svg/search.svg";
import HomerSearchBar from "../../../res/components/HomerSearchBar";
import CustomTopTabView from "../../../res/navigation/customTabBar";
import Utility, {
  deleteHiAstroFolders,
  requestContactsPermission,
  saveMasterKey,
  unhideHiAstroFolders,
} from "../../utils/Utility";
import NetworkManager from "../../../res/Network/NetworkManager";
import {
  CONTACTLIST,
  LOGOUT,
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
import { disconnectSocket, getSocket } from "../../utils/socket";
import { asyncStorageKey } from "../../utils/constant";
import { removeData, saveData } from "../../utils/storage";
import { reset } from "../../../res/navigation/rootNavigation";

const HomeScreen: React.FC = ({ navigation }: any) => {
  //const navigation = useNavigation();
  const {
    isLoading,
    setLoading,
    setAllChat,
    allchat,
    user,
    setSearchValue,
    searchValue,
    clearAllChat,
    clearGroupList,
    setInitialRouteName,
    clearUser,
    setHasContactsPermission,
    tabIndex,
    setIsSocketInstanceChanged,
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
  const appState = useRef(AppState.currentState);
  const [showLogoutPopUp, setShowLogoutPopUp] = useState(false);

  useEffect(() => {
    const checkPermission = async () => {
      const permission = await requestContactsPermission();
      Logger.log("permission", permission);
      setHasContactsPermission(permission);
      saveData("hasContactsPermission", JSON.stringify(permission));
    };
    checkPermission();
  }, []);

  // Listen for app state changes to detect when user returns from settings
  useEffect(() => {
    const handleAppStateChange = (nextAppState: any) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === "active"
      ) {
        // App has come to the foreground, check if permission was granted
        _checkPermissionAndUpdate();
      }
      appState.current = nextAppState;
    };

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange
    );
    return () => subscription?.remove();
  }, []);
  useFocusEffect(
    React.useCallback(() => {
      saveMasterKey();
      setMenuPopUp(false);
      _getUnreadNotificationCount();
      _checkPermissionAndUpdate(); // Check permission when screen comes into focus
      if (user?.loginKey == 2) {
        clearAllChat();
        clearGroupList();
        deleteHiAstroFolders();
      }
      if (isForeground) {
        setSearchText("");
      }
    }, [isForeground])
  );

  useEffect(() => {
    //requestContactsPermission();

    setTimeout(() => {
      setLoading(false);
    }, 1000);
  }, []);

  const _checkPermissionAndUpdate = async () => {
    if (isAndroid) {
      try {
        const granted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.READ_CONTACTS
        );
        if (granted) {
          setHasContactsPermission(true);
          saveData("hasContactsPermission", JSON.stringify(true));
          Logger.log(
            "Permission granted, updating contact permission state..."
          );
        } else {
          setHasContactsPermission(false);
          saveData("hasContactsPermission", JSON.stringify(false));
          Logger.log("Permission still not granted");
        }
      } catch (error) {
        Logger.log("Error checking permission:", error);
      }
    } else {
      // For iOS, just update the permission state
      const permission = await requestContactsPermission();
      setHasContactsPermission(permission);
    }
  };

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

  const _logout = async () => {
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        LOGOUT,
        undefined,
        true
      );
      Logger.log("logout res", res);
      if (res != undefined) {
        const socket = getSocket();
        if (socket) {
          socket?.off();
          socket.io.opts.reconnection = false; // stop auto reconnect
        }
        setIsSocketInstanceChanged(false);
        disconnectSocket();
        clearUser();
        setInitialRouteName(RouteNames.login);
        removeData(asyncStorageKey.access_token);
        removeData(asyncStorageKey.refresh_token);
        removeData("userData");
        removeData("loginTimeStamp");
        removeData("localRoomData");
        NetworkManager.networkManagerInstance!.token = null;
        reset(RouteNames.auth);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };
  return (
    <TouchableOpacity
      activeOpacity={1}
      style={{ flex: 1 }}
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
            {
              <Pressable
                style={{}}
                onPress={() => {
                  setMenuPopUp(!showMenuPopup);
                }}
              >
                <ThreeDot style={{ marginLeft: 10 }} />
              </Pressable>
            }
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
        <ScrollView contentContainerStyle={{ paddingBottom: 90 }}>
          <ChatListScreen tabIndex={0} navigation={navigation} />

          <Feed />
        </ScrollView>

        {!showMenuPopup ? null : (
          <AppView style={styles.menuContainer}>
            {user?.loginKey == 2 ? null : (
              <TouchableOpacity
                style={{ width: 160 }}
                onPress={() => {
                  setMenuPopUp(false);
                  navigation.navigate(RouteNames.createGroup);
                }}
              >
                <AppText style={{ marginLeft: 10 }}>Create New Group</AppText>
              </TouchableOpacity>
            )}
            {/* {user?.loginKey == 2 ? null : (
              <Line width={160} style={{ alignSelf: "center", marginTop: 5 }} />
            )} */}
            {/* {user?.loginKey == 2 ? null : (
              <TouchableOpacity
                style={{ width: 160 }}
                onPress={() => {
                  setMenuPopUp(false);
                  navigation.navigate(RouteNames.plan);
                }}
              >
                <AppText style={{ marginLeft: 10, marginTop: 10 }}>
                  Plan
                </AppText>
              </TouchableOpacity>
            )} */}
            {user?.loginKey == 2 ? null : (
              <Line width={160} style={{ alignSelf: "center", marginTop: 5 }} />
            )}

            <TouchableOpacity
              style={{ width: 160 }}
              onPress={() => {
                setMenuPopUp(false);
                navigation.navigate(RouteNames.setting);
              }}
            >
              <AppText style={{ marginLeft: 10, marginTop: 10 }}>
                Setting
              </AppText>
            </TouchableOpacity>
            <Line width={160} style={{ alignSelf: "center", marginTop: 5 }} />

            <TouchableOpacity
              style={{ width: 160 }}
              onPress={() => {
                setMenuPopUp(false);
                navigation.navigate(RouteNames.profile);
              }}
            >
              <AppText
                style={{ marginLeft: 10, marginBottom: 6, marginTop: 10 }}
              >
                Profile
              </AppText>
            </TouchableOpacity>
            <Line width={160} style={{ alignSelf: "center" }} />
            <TouchableOpacity
              style={{ width: 160 }}
              onPress={() => {
                setMenuPopUp(false);
                setShowLogoutPopUp(true);
              }}
            >
              <AppText style={{ marginLeft: 10, marginTop: 10 }}>
                Logout
              </AppText>
            </TouchableOpacity>
          </AppView>
        )}

        {user && user?.loginKey == 2 ? null : (
          <AppView
            style={{
              position: "absolute",
              bottom: isAndroid
                ? useSafeAreaInsets().bottom + 130
                : useSafeAreaInsets().bottom + 50,
              right: 20,
              //left: 0,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <TouchableOpacity
              activeOpacity={0.5}
              onPress={() => navigation.navigate(RouteNames.contact)}
              style={[styles.chatBox, { backgroundColor: theme.themeColor }]}
            >
              <ChatBox />
            </TouchableOpacity>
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
      <AppPopUp
        title="Logout"
        onConfirm={() => {
          setShowLogoutPopUp(false);
          _logout();
        }}
        message="Are you sure you want to logout?"
        visible={showLogoutPopUp}
        onClose={() => setShowLogoutPopUp(false)}
      />
    </TouchableOpacity>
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

    width: 160,
    backgroundColor: "white",
    alignItems: "flex-start",
    right: 15,
    top: isIOS ? phoneWidth * 0.3 : phoneWidth * 0.16,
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
