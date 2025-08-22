import React, { useContext, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  Pressable,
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
import {
  deleteHiAstroFolders,
  saveMasterKey,
  unhideHiAstroFolders,
} from "../../utils/Utility";
import NetworkManager from "../../../res/Network/NetworkManager";
import { CONTACTLIST } from "../../../res/Network/URL";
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
  useFocusEffect(
    React.useCallback(() => {
      saveMasterKey();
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

  return (
    <AppView style={{ flex: 1, backgroundColor: theme.white }}>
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
            marginTop: useSafeAreaInsets().top + 10,
            justifyContent: "space-between",
          }}
        >
          <AppText style={{ ...apptheme.h24_600, color: theme.themeColor }}>
            {t("hiastro")}
          </AppText>
          <AppView isRow>
            <Notification />
            {tabIndex == 1 && (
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
            )}
          </AppView>
        </AppView>
        <HomerSearchBar
          value={searchText}
          onChangeText={(text: string) => {
            Logger.log("text", text);
            setSearchText(text);
            setSearchValue(text);
          }}
        />
        <CustomTopTabView
          navigation={navigation}
          chatData={allchat}
          searchValue={searchText}
        />

        {user && user?.loginKey == 2 ? null : (
          <AppView
            style={{
              position: "absolute",
              bottom: useBottomTabBarHeight() + 50,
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
    </AppView>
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
});

export default HomeScreen;
