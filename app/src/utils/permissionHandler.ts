import { Alert, NativeModules, Platform } from "react-native";
import { PermissionsAndroid } from "react-native";
import Utility from "./Utility";
import { Logger } from "../../res/Helper";

const { AllFilesPermission } = NativeModules;

export async function requestAudioPermission() {
  if (Platform.OS === "android") {
    // Request RECORD_AUDIO permission
    const audioGranted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      {
        title: "Microphone Permission",
        message: "We need access to your microphone to send voice messages",
        buttonPositive: "OK",
      }
    );

    // Request READ_PHONE_STATE permission
    const phoneStateGranted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
      {
        title: "Phone State Permission",
        message:
          "We need access to phone state to detect ongoing calls during recording",
        buttonPositive: "OK",
      }
    );

    return (
      audioGranted === PermissionsAndroid.RESULTS.GRANTED &&
      phoneStateGranted === PermissionsAndroid.RESULTS.GRANTED
    );
    const hasAllAccess = await AllFilesPermission.isPermissionGranted();
    Logger.log("hasAllAccess", hasAllAccess);
    if (!hasAllAccess) {
      Alert.alert(
        "All Files Access Required",
        "To manage media folders properly, please enable 'All Files Access' permission in settings.",
        [
          {
            text: "Cancel",
            style: "cancel",
            onPress: () => {},
          },
          {
            text: "Open Settings",
            onPress: () => AllFilesPermission.openPermissionSettings(),
          },
        ]
      );
    } else {
    }
  }
}
