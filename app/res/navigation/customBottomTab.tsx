// CustomBottomTabs.js
import React from "react";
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
const tabs = [
  { name: "Home", icon: "home-outline" },
  { name: "Offers", icon: "pricetag-outline" },
  { name: "Settings", icon: "settings-outline" },
  { name: "Profile", icon: "person-outline" },
];

const CustomBottomTabs = ({ state, descriptors, navigation }: any) => {
  const insets = useSafeAreaInsets();

  return (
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
            onPress={onPress}
            style={styles.tabButton}
            activeOpacity={0.8}
          >
            <View style={isFocused ? styles.activeTab : styles.inactiveTab}>
              {index == 0 ? (
                isFocused ? (
                  <HomeActive style={{ marginLeft: 10 }} />
                ) : (
                  <HomeInactive style={{ marginLeft: 10 }} />
                )
              ) : index == 1 ? (
                isFocused ? (
                  <PlanActive style={{ marginLeft: 10 }} />
                ) : (
                  <PlanInactive style={{ marginLeft: 10 }} />
                )
              ) : index == 2 ? (
                isFocused ? (
                  <SettingActive style={{ marginLeft: 10 }} />
                ) : (
                  <SettingInactive style={{ marginLeft: 10 }} />
                )
              ) : index == 3 ? (
                isFocused ? (
                  <UserActive style={{ marginLeft: 10 }} />
                ) : (
                  <UserInactive style={{ marginLeft: 10 }} />
                )
              ) : null}
              {isFocused && <Text style={styles.tabText}>{label}</Text>}
            </View>
          </TouchableOpacity>
        );
      })}
    </View>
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
    flexDirection: "row",
    backgroundColor: "#6C4AB6",
    //paddingHorizontal: 12,
    height: 38,
    width: 100,
    borderRadius: 6,

    alignItems: "center",
  },
  inactiveTab: {
    padding: 8,
    alignItems: "center",
  },
  tabText: {
    color: "#FFFFFF",
    marginLeft: 6,
    fontSize: 14,
    top: isAndroid ? 2 : 0,
    fontFamily: POPPINS_REGULAR,
  },
});

export default CustomBottomTabs;
