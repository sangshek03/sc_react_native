import { Alert, NativeModules, Platform } from "react-native";
import { PermissionsAndroid } from "react-native";
import Utility from "./Utility";

const { AllFilesPermission } = NativeModules;

export async function requestAudioPermission() {
  if (Platform.OS === "android") {
    const hasAllAccess = await AllFilesPermission.isPermissionGranted();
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
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        {
          title: "Microphone Permission",
          message: "We need access to your microphone to send voice messages",
          buttonPositive: "OK",
        }
      );
      return granted === PermissionsAndroid.RESULTS.GRANTED;
    }
  }
  return true;
}
