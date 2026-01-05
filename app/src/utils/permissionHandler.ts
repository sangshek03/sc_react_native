import { Alert, NativeModules, Platform } from "react-native";
import { PermissionsAndroid } from "react-native";
import Utility from "./Utility";
import { Logger } from "../../res/Helper";

const { AllFilesPermission } = NativeModules;

export async function requestAudioPermission() {
  if (Platform.OS === "android") {
    // Check if permission is already granted first
    const alreadyGranted = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
    );
    
    if (alreadyGranted) {
      Logger.log("Audio permission already granted");
      return true;
    }

    // Request RECORD_AUDIO permission
    const audioGranted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
      {
        title: "Microphone Permission",
        message: "We need access to your microphone to send voice messages",
        buttonPositive: "OK",
      }
    );

    const isGranted = audioGranted === PermissionsAndroid.RESULTS.GRANTED;
    
    if (isGranted) {
      Logger.log("Audio permission granted");
      // Add a small delay to ensure permission is fully processed by the system
      await new Promise(resolve => setTimeout(resolve, 100));
    } else {
      Logger.log("Audio permission denied:", audioGranted);
    }

    return isGranted;
  }
  
  // iOS - permissions are handled differently
  return true;
}
