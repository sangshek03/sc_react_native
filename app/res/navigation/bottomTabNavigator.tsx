import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import HomeScreen from '../../src/screens/dashboard/HomeScreen';
import MenuScreen from '../../src/screens/dashboard/MenuScreen';
import { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RouteNames } from './routenames';
import ChatMessages from '../../src/screens/dashboard/ChatMessages';
const DashboardStack = createNativeStackNavigator();

export type RootTabParamList = {
  Home: undefined;
  Menu: undefined;
};

export type TabScreenProps = BottomTabScreenProps<RootTabParamList>;

const Tab = createBottomTabNavigator<RootTabParamList>();

const BottomTabNavigator: React.FC = () => {
  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: '#007AFF',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        // options={{
        //   tabBarIcon: ({color, size}: {color: string; size: number}) => (
        //     <Icon name="home" color={color} size={size} />
        //   ),
        // }}
      />
      <Tab.Screen
        name="Menu"
        component={MenuScreen}
        // options={{
        //   tabBarIcon: ({color, size}: {color: string; size: number}) => (
        //     <Icon name="menu" color={color} size={size} />
        //   ),
        // }}
      />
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
