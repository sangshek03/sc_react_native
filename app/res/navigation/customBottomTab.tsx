// CustomBottomTabs.js
import React, { useContext } from "react";
import { View, TouchableOpacity, Text, StyleSheet, Dimensions, Image } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import HomeActive from "../assets/svg/homeactive.svg";
import HomeInactive from "../assets/svg/homeinactive.svg";
import PlanActive from "../assets/svg/planactive.svg";
import PlanInactive from "../assets/svg/planinactive.svg";
import SettingActive from "../assets/svg/settingactive.svg";
import SettingInactive from "../assets/svg/settinginactive.svg";
import UserActive from "../assets/svg/useractive.svg";
import UserInactive from "../assets/svg/userinactive.svg";
import { POPPINS_MEDIUM, POPPINS_REGULAR, POPPINS_SEMIBOLD } from "../assets/fonts/fonts";
import { isAndroid } from "../Helper";
import useStore from "../../src/zustand/store";
import { AppView } from "../components/commonComponents";
import { RouteNames } from "./routenames";
import { ThemeContext } from "../Theme/ThemeContext";
import ChatBox from "../assets/svg/chatbox.svg";
import { homeIcon, planIcon, settingIcon, userIcon } from "../assets/Assets";
const tabs = [
  { name: "Home", icon: "home-outline" },
  { name: "Offers", icon: "pricetag-outline" },
  { name: "Settings", icon: "settings-outline" },
  { name: "Profile", icon: "person-outline" },
];

const screenWidth = Dimensions.get("window").width;

const CustomBottomTabs = ({ state, descriptors, navigation }: any) => {
  const insets = useSafeAreaInsets();
  const { user, tabIndex } = useStore();
  const theme = useContext(ThemeContext);
  return (
    <>
      <View style={[styles.container, { paddingBottom: insets.bottom + 10 }]}>
        {state.routes.map((route: any, index: any) => {
          const isFocused = state.index === index;
          const { options } = descriptors[route.key];
          const label = options.tabBarLabel ?? route.name;
          const icon = tabs[index].icon;

          const onPress = () => {
            if (!isFocused) {
              navigation.navigate(route.name);
            }
          };

          return (
            <TouchableOpacity
              key={label}
              // hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={onPress}
              style={styles.tabButton}
              activeOpacity={0.8}

            >
              <View style={{
                width: screenWidth / 4, alignItems: "center",
                justifyContent: "center",
              }}>
                {/*  <HomeActive/> */}
                <View style={isFocused ? styles.activeTab : styles.inactiveTab}>
                  {index == 0 ? (
                    isFocused ? (
                      <Image
                        source={homeIcon}
                        resizeMode="contain"
                      />
                    ) : (
                      <HomeInactive />
                    )
                  ) : index == 1 ? (
                    isFocused ? (
                      <Image
                      source={planIcon}
                      resizeMode="contain"
                    />
                      // <PlanActive />
                    ) : (
                      <PlanInactive />
                    )
                  ) : index == 2 ? (
                    isFocused ? (
                      <Image
                      source={settingIcon}
                      resizeMode="contain"
                    />
                      // <SettingActive />
                    ) : (
                      <SettingInactive />
                    )
                  ) : index == 3 ? (
                    isFocused ? (
                      <Image
                      source={userIcon}
                      resizeMode="contain"
                    />
                      // <UserActive />
                    ) : (
                      <UserInactive />
                    )
                  ) : null}

                </View>
                <Text style={isFocused ? styles.activeTabText : styles.inactiveTab}>{label}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: "#fff",
    justifyContent: "space-around",
    alignItems: "center",
    paddingTop: 10,
    borderTopWidth: 1,
    borderColor: "#eee",
  },
  tabButton: {
    //flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  activeTab: {
    //flexDirection: "row",
    backgroundColor: "#E9DFFF",
    //padding: 10,
    height: 32,
    width: 66,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,

  },
  inactiveTab: {
    padding: 5,
    height: 30,
    alignItems: "center",
    justifyContent: "center",

  },
  activeTabText: {
    color: "#000000",
    //marginLeft: 6,
    fontSize: 15,
    textAlign: "center",
    justifyContent: "center",
    alignSelf: 'center',
    fontFamily: POPPINS_SEMIBOLD,
  },
  inActiveTabText: {
    color: "#000000",
    //marginLeft: 6,
    fontSize: 15,
    textAlign: "center",
    justifyContent: "center",
    alignSelf: 'center',
    fontFamily: POPPINS_SEMIBOLD,
  },
  /*chatBox: {
    width: 50,
    height: 50,
    borderRadius: 100,

    justifyContent: "center",
    alignItems: "center",
  },*/
});

export default CustomBottomTabs;
