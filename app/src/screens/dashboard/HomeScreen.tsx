import React, { useContext, useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ImageBackground,
  SafeAreaView,
  TextInput,
} from "react-native";
import Skeleton from "react-native-reanimated-skeleton";
import {
  AppBackgroundImage,
  AppSafeArea,
  AppText,
  AppView,
} from "../../../res/components/commonComponents";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import useStore from "../../zustand/store";
import ChatListScreen from "./ChatListScreen";
import { useNavigation } from "@react-navigation/native";
import { useTranslation } from "react-i18next";
import { apptheme } from "../../../res/Theme/theme";
import Notification from "../../../res/assets/svg/notification.svg";
import { isAndroid, phoeHeight, phoneWidth } from "../../../res/Helper";
import { homeBG, searchbarBG } from "../../../res/assets/Assets";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Search from "../../../res/assets/svg/search.svg";
import HomerSearchBar from "../../../res/components/HomerSearchBar";
import CustomTopTabView from "../../../res/navigation/customTabBar";

const HomeScreen: React.FC = () => {
  const navigation = useNavigation();
  const { isLoading, setLoading } = useStore();
  const theme = useContext(ThemeContext);
  const { t } = useTranslation();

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
          position: "absolute",
          width: 270,
          height: phoeHeight,
          backgroundColor: theme.white,
          right: 0,
        }}
      ></ImageBackground>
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
        <Notification />
      </AppView>
      <HomerSearchBar />
      <CustomTopTabView navigation={navigation} />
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
});

export default HomeScreen;
