import { createNativeStackNavigator } from "@react-navigation/native-stack";
import HomeScreen from "../../src/screens/dashboard/HomeScreen";
import PlanScreen from "../../src/screens/dashboard/PlanScreen";
import SettingScreen from "../../src/screens/dashboard/SettingScreen";
import { RouteNames } from "./routenames";
import ProfileScreen from "../../src/screens/dashboard/ProfileScreen";
import useStore from "../../src/zustand/store";
import EditProfile from "../../src/screens/dashboard/EditProfile";


// Define the type for the stack navigator parameters
export type HomeStackParamList = {
    chatList: undefined;
    plan: undefined;
    setting: undefined;
    profile: undefined;
    EditProfile:undefined;
  };

//   <Tab.Screen name="Home" component={HomeScreen} />
//       <Tab.Screen name="Plan" component={PlanScreen} />
//       <Tab.Screen name="Setting" component={SettingScreen} />
//       <Tab.Screen name="Profile" component={ProfileStackScreen} />
  
  const Stack = createNativeStackNavigator<HomeStackParamList>();
  
  const HomeNavigator: React.FC = () => {
      const { initialRouteName, isOnboardingCompleted } = useStore();
    return (
      <Stack.Navigator
        initialRouteName={
          isOnboardingCompleted ? RouteNames.chatList : initialRouteName
        }
        screenOptions={{
          headerShown: false,
          animation: "slide_from_right",
        }}
      >
        <Stack.Screen name={RouteNames.chatList} component={HomeScreen} />
        <Stack.Screen name={RouteNames.plan} component={PlanScreen} />
        <Stack.Screen name={RouteNames.setting} component={SettingScreen} />
        <Stack.Screen name={RouteNames.profile} component={ProfileScreen} />
        <Stack.Screen name={RouteNames.editprofile} component={EditProfile} />
        
      </Stack.Navigator>
    );
  };
  
  export default HomeNavigator;