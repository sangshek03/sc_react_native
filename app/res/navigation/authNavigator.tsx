import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from '../../src/screens/auth/LoginScreen';
import Componentlist from '../../src/screens/componentlist';
import OTPScreen from '../../src/screens/auth/OTPScreen';
import SignUpScreen from '../../src/screens/auth/SignupScreen';
import { RouteNames } from './routenames';
import SignUpDetails from '../../src/screens/auth/SignupDetails';

// Define the type for the stack navigator parameters
export type AuthStackParamList = {
  Componentlist: undefined;
  Login: undefined;
  Signup: undefined;
  OTP: undefined;
  bottomTab: undefined;
  SignupDetails: undefined;
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

const AuthNavigator: React.FC = () => {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name={RouteNames.login} component={LoginScreen} />
      <Stack.Screen name={RouteNames.signup} component={SignUpScreen} />
      <Stack.Screen name={RouteNames.otp} component={OTPScreen} />
      <Stack.Screen name={RouteNames.signupdetails} component={SignUpDetails} />
    </Stack.Navigator>
  );
};

export default AuthNavigator;
