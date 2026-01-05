import React, { Component, useEffect } from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import LoginScreen from "../../src/screens/auth/LoginScreen";
import Componentlist from "../../src/screens/componentlist";
import OTPScreen from "../../src/screens/auth/OTPScreen";
import SignUpScreen from "../../src/screens/auth/SignupScreen";
import { RouteNames } from "./routenames";
import SignUpDetails from "../../src/screens/auth/SignupDetails";
import OnboardingScreen from "../../src/screens/onboarding";
import ErrorScreen from "../Network/ErrorScreen";
import useStore from "../../src/zustand/store";
import { getData } from "../../src/utils/storage";
import ResetPassword from "../../src/screens/auth/ResetPassword";

// Define the type for the stack navigator parameters
export type AuthStackParamList = {
  Componentlist: undefined;
  Login: undefined;
  Signup: undefined;
  OTP: undefined;
  bottomTab: undefined;
  SignupDetails: undefined;
  onboarding: undefined;
  resetpassword: undefined;
  Error: undefined; // Changed from 'error' to 'Error' to match RouteNames
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

const AuthNavigator: React.FC = () => {
  const { initialRouteName, setIsOnboardingCompleted, isOnboardingCompleted } =
    useStore();

  useEffect(() => {
    getData("phonenumber").then((value) => {
      if (!value) {
        setIsOnboardingCompleted(false);
      }
    });
  }, []);

  return (
    <Stack.Navigator
      initialRouteName={
        isOnboardingCompleted ? RouteNames.login : initialRouteName
      }
      screenOptions={{
        headerShown: false,
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name={RouteNames.onboarding} component={OnboardingScreen} />
      <Stack.Screen name={RouteNames.login} component={LoginScreen} />
      <Stack.Screen name={RouteNames.signup} component={SignUpScreen} />
      <Stack.Screen name={RouteNames.otp} component={OTPScreen} />
      <Stack.Screen name={RouteNames.signupdetails} component={SignUpDetails} />
      <Stack.Screen name={RouteNames.Error} component={ErrorScreen} />
      <Stack.Screen name={RouteNames.resetpassword} component={ResetPassword} />
    </Stack.Navigator>
  );
};

export default AuthNavigator;
