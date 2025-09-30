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
import EditProfile from "../../src/screens/dashboard/EditProfile";
import Group from "../../src/screens/dashboard/Group";
import Feed from "../../src/screens/dashboard/Feed";
import ContactScreen from "../../src/screens/dashboard/ContactScreen";
import ErrorScreen from "../Network/ErrorScreen";
import CreateGroup from "../../src/screens/dashboard/CreateGroup";
import NewGroup from "../../src/screens/dashboard/NewGroup";
import GroupDetails from "../../src/screens/dashboard/GroupDetails";
import EditGroup from "../../src/screens/dashboard/EditGroup";
import UserChatDetails from "../../src/screens/dashboard/UserChatDetails";
import FeedChat from "../../src/screens/dashboard/FeedChat";
import AllChatMedia from "../../src/screens/dashboard/AllChatMedia";
import MediaPreviewScreen from "../../src/screens/MediaPreview";
import Notification from "../../src/screens/Notification";
import HomeNavigator from "./homeNavigator";
import ForwardMessage from "../../src/screens/dashboard/ForwardMessage";
const DashboardStack = createNativeStackNavigator();

export type RootTabParamList = {
  Home: undefined;
  Plan: undefined;
  Setting: undefined;
  Profile: undefined;
};

export type TabScreenProps = BottomTabScreenProps<RootTabParamList>;

const Tab = createBottomTabNavigator<RootTabParamList>();

const ProfileStack = createNativeStackNavigator();

const ProfileStackScreen = () => {
  return (
    <ProfileStack.Navigator screenOptions={{ headerShown: false }}>
      <ProfileStack.Screen name="Myrofile" component={ProfileScreen} />
      <ProfileStack.Screen name="EditProfile" component={EditProfile} />
    </ProfileStack.Navigator>
  );
};

const BottomTabNavigator: React.FC = () => {
  return (
    <Tab.Navigator
      tabBar={(props) => <CustomBottomTabs {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      {/* <Tab.Screen name="Home" component={HomeScreen} /> */}
      <Tab.Screen name="Plan" component={PlanScreen} />
      <Tab.Screen name="Setting" component={SettingScreen} />
      <Tab.Screen name="Profile" component={ProfileStackScreen} />
    </Tab.Navigator>
  );
};

const ParentNavigator = () => {
  return (
    <DashboardStack.Navigator
      screenOptions={{
        headerShown: false,
        //animation: "slide_from_right",
      }}
    >
      <DashboardStack.Screen
        name="tab"
        // component={BottomTabNavigator}
        component={HomeNavigator}
        options={{ headerShown: false }}
      />
      <DashboardStack.Screen name="Group" component={Group} />
      <DashboardStack.Screen name="Feed" component={Feed} />
      <DashboardStack.Screen
        name={RouteNames.chatmessages}
        component={ChatMessages}
        options={{ headerShown: false }}
      />
      <DashboardStack.Screen
        name={RouteNames.contact}
        component={ContactScreen}
        options={{ headerShown: false }}
      />
      <DashboardStack.Screen
        name={RouteNames.createGroup}
        component={CreateGroup}
        options={{ headerShown: false }}
      />
      <DashboardStack.Screen
        name={RouteNames.newGroup}
        component={NewGroup}
        options={{ headerShown: false }}
      />
      <DashboardStack.Screen
        name={RouteNames.groupDetails}
        component={GroupDetails}
        options={{ headerShown: false }}
      />
      <DashboardStack.Screen
        name={RouteNames.editGroup}
        component={EditGroup}
        options={{ headerShown: false }}
      />
      <DashboardStack.Screen
        name={RouteNames.userchatdetails}
        component={UserChatDetails}
        options={{ headerShown: false }}
      />
      <DashboardStack.Screen
        name={RouteNames.feedChat}
        component={FeedChat}
        options={{ headerShown: false }}
      />
      <DashboardStack.Screen
        name={RouteNames.allChatMedia}
        component={AllChatMedia}
        options={{ headerShown: false }}
      />

      <DashboardStack.Screen
        name={RouteNames.notification}
        component={Notification}
        options={{ headerShown: false }}
      />
      <DashboardStack.Screen
        name={RouteNames.forwardmessage}
        component={ForwardMessage}
        options={{ headerShown: false }}
      />
      <DashboardStack.Screen name={RouteNames.Error} component={ErrorScreen} />
    </DashboardStack.Navigator>
  );
};

export default ParentNavigator;
