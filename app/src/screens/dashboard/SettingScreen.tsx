import {
  Alert,
  Linking,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import React, { useContext, useState } from "react";
import {
  AppIcon,
  AppPopUp,
  AppSafeArea,
  AppText,
  AppView,
  CommonHeader,
} from "../../../res/components/commonComponents";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import { useTranslation } from "react-i18next";
import { apptheme } from "../../../res/Theme/theme";
import { Logger, phoneWidth, sendInvite } from "../../../res/Helper";
import NetworkManager from "../../../res/Network/NetworkManager";
import {
  BASE_URL,
  ENABLE_DISABLE_NOTIFICATION,
  LOGOUT,
  policyUrl,
} from "../../../res/Network/URL";
import { removeData } from "../../utils/storage";
import { asyncStorageKey } from "../../utils/constant";
import { RouteNames } from "../../../res/navigation/routenames";
import { reset } from "../../../res/navigation/rootNavigation";
import ArrowRight from "../../../res/assets/svg/arrow-right.svg";
import Polygon from "../../../res/assets/svg/Polygon.svg";
import InviteFriend from "../../../res/assets/svg/invitefriend.svg";
import PrivacyPolicy from "../../../res/assets/svg/pp.svg";
import TermsOfService from "../../../res/assets/svg/tc.svg";
import Logout from "../../../res/assets/svg/logout.svg";
import Line from "../../../res/assets/svg/Line.svg";
import Notification from "../../../res/assets/svg/notification.svg";
import OFF from "../../../res/assets/svg/off.svg";
import ON from "../../../res/assets/svg/on.svg";
import useStore from "../../zustand/store";
import { disconnectSocket, getSocket } from "../../utils/socket";
import { keyIcon } from "../../../res/assets/Assets";
const menuItems = [
  // {
  //   id: 1,
  //   title: "Invite a Friend",
  //   lefticon: <InviteFriend />,
  //   icon: <Polygon />,
  // },
  {
    id: 4,
    title: "Change Password",
    lefticon: <PrivacyPolicy />,
    icon: <Polygon />,
  },
  {
    id: 5,
    title: "Change Secret Code",
    lefticon: <PrivacyPolicy />,
    icon: <Polygon />,
  },
  {
    id: 2,
    title: "Privacy Policy",
    lefticon: <PrivacyPolicy />,
    icon: <Polygon />,
  },
  {
    id: 3,
    title: "Terms of Service",
    lefticon: <TermsOfService />,
    icon: <Polygon />,
  },
];
const SettingScreen = ({ navigation }: any) => {
  const theme = useContext(ThemeContext);
  const { t } = useTranslation();
  const { setInitialRouteName, clearUser } = useStore();
  const { setUser, user } = useStore();
  const normalMenuItems = [
    {
      id: 1,
      title: "Invite a Friend",
      lefticon: <InviteFriend />,
      icon: <Polygon />,
    },
    {
      id: 4,
      title: "Change Password",
      lefticon: keyIcon,
      icon: <Polygon />,
    },
    {
      id: 5,
      title: "Change Secret Code",
      lefticon: keyIcon,
      icon: <Polygon />,
    },
    {
      id: 2,
      title: "Privacy Policy",
      lefticon: <PrivacyPolicy />,
      icon: <Polygon />,
    },
    {
      id: 3,
      title: "Terms of Service",
      lefticon: <TermsOfService />,
      icon: <Polygon />,
    },
  ];

  const secretCodeMenuItems = [
    {
      id: 1,
      title: "Invite a Friend",
      lefticon: <InviteFriend />,
      icon: <Polygon />,
    },

    {
      id: 2,
      title: "Privacy Policy",
      lefticon: <PrivacyPolicy />,
      icon: <Polygon />,
    },
    {
      id: 3,
      title: "Terms of Service",
      lefticon: <TermsOfService />,
      icon: <Polygon />,
    },
  ];
  const menuItems = user?.loginKey == 2 ? secretCodeMenuItems : normalMenuItems;
  const { isNotification } = user || {};
  const [showNotificationEnableDisable, setNotificationEnableDisable] =
    useState(isNotification);
  const [showLogoutPopUp, setShowLogoutPopUp] = useState(false);
  Logger.log("uu", user);
  const _logout = async () => {
    try {
      const res = await NetworkManager.networkManagerInstance?.get(
        LOGOUT,
        undefined,
        true,
      );
      Logger.log("logout res", res);
      if (res != undefined) {
        const socket = getSocket();
        if (socket) {
          socket?.off();
          socket.io.opts.reconnection = false; // stop auto reconnect
        }
        disconnectSocket();
        clearUser();
        removeData("localRoomData");
        setInitialRouteName(RouteNames.login);
        removeData(asyncStorageKey.access_token);
        removeData(asyncStorageKey.refresh_token);
        removeData("userData");
        removeData("loginTimeStamp");
        NetworkManager.networkManagerInstance!.token = null;
        reset(RouteNames.auth);
      }
    } catch (error) {
      Logger.log("error", error);
    }
  };

  const _notificationEnableDisable = async () => {
    try {
      const param = {
        isNotification: !showNotificationEnableDisable,
      };
      Logger.log("ppp", param);
      const resp = await NetworkManager.networkManagerInstance?.patch(
        `${ENABLE_DISABLE_NOTIFICATION}`,
        param,
        false,
      );
      Logger.log("Enable Notfication Response", resp);
      if (resp !== undefined && resp.code === 200) {
        const status = resp.data.isNotification;
        Logger.log("status", status);
        setUser({ ...user, isNotification: status });

        setNotificationEnableDisable(!showNotificationEnableDisable);
      }
    } catch (error) {
      Logger.log("Error Notification", error);
    }
  };

  return (
    <AppSafeArea style={{ flex: 1, backgroundColor: theme.white }}>
      <CommonHeader title={"Settings"} isRightButtonVisible={false} />

      <AppView
        isRow
        style={{ marginTop: 20, marginHorizontal: 15, alignItems: "center" }}
      >
        <AppView isRow style={{ alignItems: "center" }}>
          <Notification />

          <AppText
            style={{
              ...apptheme.h16_400,
              marginLeft: 10,
              color: theme.primaryBlack,
            }}
          >
            {"Notification"}
          </AppText>
        </AppView>
        <TouchableOpacity
          style={{ position: "absolute", right: 0 }}
          onPress={() => {
            _notificationEnableDisable();
          }}
        >
          <View style={styles.toggleShadow}>
            <View style={styles.toggleContainer}>
              {showNotificationEnableDisable ? <ON /> : <OFF />}
            </View>
          </View>
        </TouchableOpacity>
      </AppView>
      <Line style={{ alignSelf: "center", marginTop: 20 }} />
      {menuItems.map((item, index) => (
        <AppView key={index}>
          <TouchableOpacity
            onPress={async () => {
              if (item.id == 1) {
                const url = "https://sirenchat.net/";
                try {
                  sendInvite(url);
                } catch (error) {
                  console.error("Share failed:", error);
                }
              } else if (item.id == 2) {
                Linking.openURL(`${policyUrl}/privacy-policy/`);
              } else if (item.id == 3) {
                Linking.openURL(`${policyUrl}/terms-conditions/`);
              } else if (item.id == 4) {
                navigation.navigate(RouteNames.resetpassword, {
                  fromSetting: true,
                  changePassword: true,
                  changeSecretCode: false,
                });
              } else if (item.id == 5) {
                navigation.navigate(RouteNames.resetpassword, {
                  fromSetting: true,
                  changeSecretCode: true,
                  changePassword: false,
                });
              }
            }}
            style={styles.menuContainer}
          >
            <AppView isRow style={{ alignItems: "center" }}>
              {item.id == 4 || item.id == 5 ? (
                <AppView
                  style={{
                    ...styles.keyIconContainer,
                    backgroundColor: "#F6F1FF",
                  }}
                >
                  <AppIcon
                    iconstyle={{
                      tintColor: theme.themeColor,
                      width: 24,
                      height: 24,
                    }}
                    source={keyIcon}
                  />
                </AppView>
              ) : (
                item.icon
              )}
              <AppView
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: 8,
                  top: 9,
                  right: 0,
                }}
              >
                {item.lefticon}
              </AppView>

              <AppText
                style={{
                  ...apptheme.h16_400,
                  marginLeft: 10,
                  color: theme.primaryBlack,
                }}
              >
                {item.title}
              </AppText>
            </AppView>
            <ArrowRight />
          </TouchableOpacity>
          <Line style={{ alignSelf: "center" }} />
        </AppView>
      ))}
      <TouchableOpacity
        activeOpacity={0.5}
        onPress={() => {
          setShowLogoutPopUp(true);
        }}
        style={{
          ...styles.logoutContainer,
          backgroundColor: theme.colorBFF,
          borderColor: theme.colorF1,
        }}
      >
        <Polygon style={{ marginLeft: 15 }} />
        <AppView
          style={{
            position: "absolute",
            bottom: 0,
            left: 23,
            top: 0,
            right: 0,
            alignSelf: "center",
            justifyContent: "center",
          }}
        >
          <Logout />
        </AppView>

        <AppText
          style={{
            ...apptheme.h16_400,
            color: theme.primaryBlack,
            marginLeft: 20,
          }}
        >
          {t("logout")}
        </AppText>
      </TouchableOpacity>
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
    </AppSafeArea>
  );
};
export default SettingScreen;

const styles = StyleSheet.create({
  logoutContainer: {
    flexDirection: "row",
    alignItems: "center",

    position: "absolute",
    borderWidth: 1,
    width: phoneWidth,
    height: 83,
    bottom: 40,
  },
  menuContainer: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginVertical: 10,
    marginHorizontal: 15,
    paddingVertical: 10,
  },
  toggleShadow: {
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 20,
    backgroundColor: "transparent",
    borderRadius: 20,
    padding: 2,
  },
  toggleContainer: {
    backgroundColor: "transparent",
    borderRadius: 0,
    padding: 0,
  },
  keyIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 100,

    alignItems: "center",
    justifyContent: "center",
  },
});
