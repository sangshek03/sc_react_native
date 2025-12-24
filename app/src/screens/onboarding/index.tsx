import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Image,
} from "react-native";
import React, { useContext, useState } from "react";
import {
  AppButton,
  AppImage,
  AppText,
  AppView,
} from "../../../res/components/commonComponents";
import { useTranslation } from "react-i18next";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import { phoeHeight, phoneWidth } from "../../../res/Helper";
import { apptheme } from "../../../res/Theme/theme";
import { introData } from "../../utils/dummyData";
import { buttonBG, onboarding } from "../../../res/assets/Assets";
import ThreeArrow from "../../../res/assets/svg/threearrow.svg";
import { RouteNames } from "../../../res/navigation/routenames";
import { useNavigation } from "@react-navigation/native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AuthStackParamList } from "../../../res/navigation/authNavigator";
import Buttonbg from "../../../res/assets/svg/buttonbg.svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import useStore from "../../zustand/store";
import { navigateToScreen } from "../../../res/navigation/rootNavigation";
import { saveData } from "../../utils/storage";
const OnboardingScreen: React.FC<
  NativeStackScreenProps<AuthStackParamList, "onboarding">
> = ({ navigation }) => {
  const { t } = useTranslation();
  const theme = useContext(ThemeContext);
  const [sliderState, setSliderState] = useState({ currentPage: 0 });
  const width = phoneWidth - 20;
  const { setIsOnboardingCompleted } = useStore();
  const setSliderPage = (event: any) => {
    const { x } = event.nativeEvent.contentOffset;
    const indexOfNextScreen = Math.round(x / width);

    setSliderState({
      ...sliderState,
      currentPage: indexOfNextScreen,
    });
  };
  const { currentPage: pageIndex } = sliderState;

  return (
    <AppView
      style={{
        flex: 1,
        backgroundColor: theme.white,
      }}
    >
      <AppImage
        source={onboarding}
        resizeMode="contain"
        style={{ width: phoneWidth, height: 493 }}
      />
      <ScrollView
        scrollEnabled={false}
        style={{}}
        contentContainerStyle={{
          justifyContent: "center",
          alignItems: "center",
          height: "50%",
        }}
        horizontal={true}
        scrollEventThrottle={16}
        pagingEnabled={true}
        showsHorizontalScrollIndicator={false}
        onScroll={(event) => {
          setSliderPage(event);
        }}
      >
        <AppView isRow style={{}}>
          {introData.map((item, index) => {
            return (
              <AppView
                key={index}
                style={{
                  alignItems: "center",
                  justifyContent: "center",
                  width: phoneWidth,
                }}
              >
                <AppText
                  style={{
                    ...apptheme.h23_600,
                    textAlign: "center",
                    marginTop: 0,
                    color: theme.primaryBlack,
                  }}
                >
                  {item.text}
                </AppText>
              </AppView>
            );
          })}
        </AppView>
      </ScrollView>
      <AppView
        isRow
        style={{
          ...styles.paginationWrapper,
        }}
      >
        {introData.map((key, index) => (
          <AppView
            style={{
              ...styles.paginationDots,
              height: pageIndex === index ? 4 : 4,
              width: pageIndex === index ? 16 : 4,
              borderRadius: 56,
              backgroundColor:
                pageIndex === index ? theme.themeColor : theme.colorC5,
            }}
            key={index}
          />
        ))}
      </AppView>
      <TouchableOpacity
        onPress={() => {
          saveData("isOnboardingCompleted", true);
          navigateToScreen(RouteNames.login);
        }}
        activeOpacity={0.8}
        style={[{ alignSelf: "center", marginBottom: 30 }]}
      >
        <Buttonbg width={phoneWidth - 30} />
        <AppView
          isRow
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            top: 0,
            alignItems: "center",
            marginHorizontal: 15,
            justifyContent: "space-between",
          }}
        >
          <AppText style={{ ...apptheme.h16_500, color: theme.white }}>
            {t("getstarted")}
          </AppText>
          <ThreeArrow />
        </AppView>
      </TouchableOpacity>
    </AppView>
  );
};

export default OnboardingScreen;

const styles = StyleSheet.create({
  paginationWrapper: {
    position: "absolute",
    bottom: phoeHeight * 0.22,
    left: 0,
    right: 0,
    alignSelf: "center",
    justifyContent: "center",
    alignItems: "center",
  },
  paginationDots: {
    marginLeft: 5,
    bottom: -20,
  },
});
