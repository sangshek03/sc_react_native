import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import HomeScreen from "../../src/screens/dashboard/HomeScreen";
import { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { RouteNames } from "./routenames";
import ChatMessages from "../../src/screens/dashboard/ChatMessages";
import CustomBottomTabs from "./customBottomTab";
import PlanScreen from "../../src/screens/dashboard/PlanScreen";
import SettingScreen from "../../src/screens/dashboard/SettingScreen";
import ProfileScreen from "../../src/screens/dashboard/ProfileScreen";
const DashboardStack = createNativeStackNavigator();

export type RootTabParamList = {
  Home: undefined;
  Plan: undefined;
  Setting: undefined;
  Profile: undefined;
};

export type TabScreenProps = BottomTabScreenProps<RootTabParamList>;

const Tab = createBottomTabNavigator<RootTabParamList>();

const BottomTabNavigator: React.FC = () => {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomBottomTabs {...props} />}
      screenOptions={{
        tabBarActiveTintColor: "#007AFF",
        tabBarInactiveTintColor: "gray",
        headerShown: false,
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Plan" component={PlanScreen} />
      <Tab.Screen name="Setting" component={SettingScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
};

const ParentNavigator = () => {
  return (
    <DashboardStack.Navigator
      screenOptions={{
        headerShown: false,
      }}
    >
      <DashboardStack.Screen
        name="tab"
        component={BottomTabNavigator}
        options={{ headerShown: false }}
      />
      <DashboardStack.Screen
        name={RouteNames.chatmessages}
        component={ChatMessages}
        options={{ headerShown: false }}
      />
    </DashboardStack.Navigator>
  );
};

export default ParentNavigator;
