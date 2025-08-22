// CustomBottomTabs.js
import React, { useContext } from "react";
import { View, TouchableOpacity, Text, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import HomeActive from "../assets/svg/homeactive.svg";
import HomeInactive from "../assets/svg/homeinactive.svg";
import PlanActive from "../assets/svg/planactive.svg";
import PlanInactive from "../assets/svg/planinactive.svg";
import SettingActive from "../assets/svg/settingactive.svg";
import SettingInactive from "../assets/svg/settinginactive.svg";
import UserActive from "../assets/svg/useractive.svg";
import UserInactive from "../assets/svg/userinactive.svg";
import { POPPINS_REGULAR } from "../assets/fonts/fonts";
import { isAndroid } from "../Helper";
import useStore from "../../src/zustand/store";
import { AppView } from "../components/commonComponents";
import { RouteNames } from "./routenames";
import { ThemeContext } from "../Theme/ThemeContext";
import ChatBox from "../assets/svg/chatbox.svg";
const tabs = [
  { name: "Home", icon: "home-outline" },
  { name: "Offers", icon: "pricetag-outline" },
  { name: "Settings", icon: "settings-outline" },
  { name: "Profile", icon: "person-outline" },
];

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
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={onPress}
              style={styles.tabButton}
              activeOpacity={0.8}
            >
              <View style={isFocused ? styles.activeTab : styles.inactiveTab}>
                {index == 0 ? (
                  isFocused ? (
                    <HomeActive style={{ marginTop: 6 }} />
                  ) : (
                    <HomeInactive style={{}} />
                  )
                ) : index == 1 ? (
                  isFocused ? (
                    <PlanActive style={{ marginTop: 6 }} />
                  ) : (
                    <PlanInactive style={{}} />
                  )
                ) : index == 2 ? (
                  isFocused ? (
                    <SettingActive style={{ marginTop: 6 }} />
                  ) : (
                    <SettingInactive style={{}} />
                  )
                ) : index == 3 ? (
                  isFocused ? (
                    <UserActive style={{ marginTop: 6 }} />
                  ) : (
                    <UserInactive style={{}} />
                  )
                ) : null}
                {isFocused && <Text style={styles.tabText}>{label}</Text>}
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
    backgroundColor: "#6C4AB6",
    //padding: 10,
    height: 55,
    width: 60,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
  },
  inactiveTab: {
    padding: 8,
    alignItems: "center",
  },
  tabText: {
    color: "#FFFFFF",
    //marginLeft: 6,
    fontSize: 14,

    fontFamily: POPPINS_REGULAR,
  },
  chatBox: {
    width: 50,
    height: 50,
    borderRadius: 100,

    justifyContent: "center",
    alignItems: "center",
  },
});

export default CustomBottomTabs;
