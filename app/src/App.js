import React, { useState, useEffect } from "react";
import { View, Text } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import AuthNavigator from "../res/navigation/authNavigator";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import BottomTabNavigator from "../res/navigation/bottomTabNavigator";
import Utility from "./utils/Utility";
import ParentNavigator from "../res/navigation/bottomTabNavigator";
import { enableScreens } from "react-native-screens";
enableScreens(false); // disable optimization to avoid RNCViewPager issues

const Stack = createNativeStackNavigator();

const App = () => {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setTimeout(() => {
      setIsLoading(false);
    }, 3000);
  }, []);

  Utility.sharedInstance.HOC = {
    showHideProgressBar: (status) => {
      console.log(status);
    },
  };
  return (
    <View style={{ flex: 1 }}>
      <NavigationContainer>
        {isLoading ? (
          <View
            style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
          >
            <Text>{"Loading..."}</Text>
          </View>
        ) : (
          <>
            <Stack.Navigator
              initialRouteName={"bottomTab"}
              screenOptions={{ headerShown: false }}
            >
              <Stack.Screen name="auth" component={AuthNavigator} />
              <Stack.Screen name="bottomTab" component={ParentNavigator} />
            </Stack.Navigator>
          </>
        )}
      </NavigationContainer>
    </View>
  );
};

export default App;
