import { Platform } from "react-native";
import DeviceInfo from "react-native-device-info";

interface IResponse {
  code: number;
  error: string;
  message: string;
  errorStatus?: number;
  _isDeactivated?: number;
}

const responseHandler = (response: IResponse, apiUrl: string) => {
  console.log("error", response, apiUrl);
};

const commonHeader = {
  currentversion: DeviceInfo.getVersion(),
  devicetype: Platform.OS === "android" ? "android" : "ios",
  apptype: "app",
};

export { responseHandler, commonHeader };
