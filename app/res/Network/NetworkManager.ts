import { Alert, Linking, Platform } from "react-native";
import Utility from "../../src/utils/Utility";
import { commonHeader } from "./NetworkUtil";
import { navigateToScreen, reset } from "../navigation/rootNavigation";
import axios, { AxiosRequestConfig } from "axios";
import axios1 from "axios";

import { BASE_URL } from "./URL";
import { isIOS, Logger, sendInvite } from "../Helper";
import { removeData } from "../../src/utils/storage";
import { asyncStorageKey } from "../../src/utils/constant";
import { RouteNames } from "../navigation/routenames";
import keys from "../../src/utils/keys";
import { disconnectSocket } from "../../src/utils/socket";

type AxiosConfig = {
  headers?: Record<string, string>;
  params?: any;
};

interface NetworkResponse {
  data: any;
  message?: string;
  code?: number;
}

interface NetworkError {
  response?: {
    data: {
      message?: string;
      code?: number;
    };
  };
  message?: string;
  code?: string;
}

export default class NetworkManager {
  static networkManagerInstance: NetworkManager | null = null;
  isInternetConnected: boolean = false;
  token: string | null = null;
  language: string = "en";

  static axios = axios.create({
    baseURL: BASE_URL, //base url enter here
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...commonHeader,
    },
  });

  progressBarRequest = (status: boolean): void => {
    Utility.sharedInstance.HOC.showHideProgressBar(status);
  };

  generateAccessToken = () => {
    Utility.sharedInstance.HOC.generateAccessToken();
  };

  showPreview = (status: boolean, imageUri: string, fileType?: string) => {
    Utility.sharedInstance.HOC.showPreview(status, imageUri, fileType);
  };

  private getToken = (): string | null => {
    return this.token;
  };

  async get(
    url: string,
    body?: any,
    showProgressBar: boolean = false,
    islogout?: boolean,
    config?: AxiosRequestConfig,
  ): Promise<any> {
    Logger.log("showProgressBar", showProgressBar);
    try {
      Logger.log("stcking 00");
      if (showProgressBar) {
        this.progressBarRequest(true);
      }

      const token = this.getToken();
      Logger.log("stucking 01");
      const _body = body ? body : {};

      const latestConfig = NetworkManager.networkManagerInstance?.token
        ? {
            headers: {
              Authorization: NetworkManager.networkManagerInstance.token,
              deviceToken: keys.fcmtoken,
              ...commonHeader,
            },
          }
        : config;
      Logger.log("stucking 02", url, "--", latestConfig);
      const response = await axios1.get(BASE_URL + url, latestConfig);
      console.log("Get type", response);
      this.progressBarRequest(false);
      return response.data;
    } catch (error) {
      this.progressBarRequest(false);
      console.log("api error", error);
      this.handleErrors(error as NetworkError);
    }
  }

  async post(
    url: string,
    body: any,
    showProgressBar: boolean = false,
    config?: AxiosRequestConfig,
  ): Promise<any> {
    Logger.log("Post", BASE_URL, url, body);
    try {
      if (showProgressBar) {
        this.progressBarRequest(true);
      }

      const token = this.getToken();
      const latestConfig = {
        headers: {
          Authorization: NetworkManager.networkManagerInstance?.token,
          deviceToken: keys.fcmtoken,
          ...commonHeader,
        },
      };

      const response = await NetworkManager.axios.post(url, body, latestConfig);
      console.log("Post type", url, body, response);
      this.progressBarRequest(false);
      return response.data;
    } catch (error) {
      this.progressBarRequest(false);
      console.log("api error", error);
      this.handleErrors(error as NetworkError);
    }
  }

  async multipartPost(
    url: string,
    body: any,
    showProgressBar: boolean = false,
    config?: AxiosRequestConfig,
  ): Promise<any> {
    Logger.log("multipartPost", BASE_URL, url, body);
    try {
      if (showProgressBar) {
        this.progressBarRequest(true);
      }

      const token = this.getToken();
      const latestConfig = {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: NetworkManager.networkManagerInstance?.token,
          deviceToken: keys.fcmtoken,
        },
      };
      Logger.log("latestConfig", latestConfig);
      const response = await NetworkManager.axios.post(url, body, latestConfig);
      console.log("Post type", url, body, response);
      this.progressBarRequest(false);
      return response.data;
    } catch (error) {
      this.progressBarRequest(false);
      console.log("api error", error);
      this.handleErrors(error as NetworkError);
    }
  }

  async multipartPut(
    url: string,
    body: any,
    showProgressBar: boolean = false,
    config?: AxiosRequestConfig,
  ): Promise<any> {
    Logger.log("multipartPost", BASE_URL, url, body);
    try {
      if (showProgressBar) {
        this.progressBarRequest(true);
      }

      const token = this.getToken();
      const latestConfig = {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: NetworkManager.networkManagerInstance?.token,
          deviceToken: keys.fcmtoken,
        },
      };
      Logger.log("latestConfig", latestConfig);
      const response = await NetworkManager.axios.put(url, body, latestConfig);
      console.log("Post type", url, body, response);
      this.progressBarRequest(false);
      return response.data;
    } catch (error) {
      this.progressBarRequest(false);
      console.log("api error", error);
      this.handleErrors(error as NetworkError);
    }
  }

  async put(
    url: string,
    body: any,
    showProgressBar: boolean = false,
    config?: AxiosRequestConfig,
  ): Promise<any> {
    try {
      if (showProgressBar) {
        this.progressBarRequest(true);
      }

      const token = this.getToken();
      const latestConfig = NetworkManager.networkManagerInstance?.token
        ? {
            headers: {
              Authorization: NetworkManager.networkManagerInstance.token,
              deviceToken: keys.fcmtoken,
              ...commonHeader,
            },
          }
        : config;
      const response = await NetworkManager.axios.put(url, body, latestConfig);
      console.log("Post type", url, body, response);
      this.progressBarRequest(false);
      return response.data;
    } catch (error) {
      this.progressBarRequest(false);
      console.log("api error", error);
      this.handleErrors(error as NetworkError);
    }
  }

  async patch(
    url: string,
    body: any,
    showProgressBar: boolean,
    config?: AxiosRequestConfig,
  ): Promise<any> {
    try {
      if (showProgressBar) {
        this.progressBarRequest(true);
      }

      const token = this.getToken();
      const latestConfig = NetworkManager.networkManagerInstance?.token
        ? {
            headers: {
              Authorization: NetworkManager.networkManagerInstance.token,
              deviceToken: keys.fcmtoken,
              ...commonHeader,
            },
          }
        : config;
      const response = await NetworkManager.axios.patch(
        url,
        body,
        latestConfig,
      );
      if (response) {
        this.progressBarRequest(false);
        return response.data;
      }
    } catch (error) {
      this.progressBarRequest(false);
      console.log("api error", error);
      this.handleErrors(error as NetworkError);
    }
  }

  async delete(
    url: string,
    body: any,
    showProgressBar: boolean,
    config?: AxiosRequestConfig,
  ): Promise<any> {
    try {
      if (showProgressBar) {
        this.progressBarRequest(true);
      }

      const token = this.getToken();
      const latestConfig = NetworkManager.networkManagerInstance?.token
        ? {
            headers: {
              Authorization: NetworkManager.networkManagerInstance.token,
              ...commonHeader,
            },
          }
        : config;
      const response = await NetworkManager.axios.delete(url, latestConfig);
      if (response) {
        this.progressBarRequest(false);
        return response.data;
      }
    } catch (error) {
      this.progressBarRequest(false);
      console.log("api error", error);
      this.handleErrors(error as NetworkError);
    }
  }

  private handleErrors(error: NetworkError): void {
    if (error.response) {
      Logger.log("error", error.response);
      const message = error.response.data.message;
      const errorMessage = message
        ? message
        : "Something Went Wrong, Please Try Again";

      if (
        error.response.data.code === 403 ||
        error.response.data.code === 410
      ) {
        // Handle
        removeData(asyncStorageKey.access_token);
        removeData(asyncStorageKey.refresh_token);
        NetworkManager.networkManagerInstance!.token = null;
        reset(RouteNames.auth);
      } else if (error.response.data.code === 401) {
        //this.generateAccessToken();
        // Handle 401
        if (
          error?.response?.data?.message === "Invalid Token" ||
          error?.response?.data?.message ===
            "Session expired! Please login again."
        ) {
          disconnectSocket();
          removeData(asyncStorageKey.access_token);
          removeData(asyncStorageKey.refresh_token);
          NetworkManager.networkManagerInstance!.token = null;
          reset(RouteNames.auth);
        } else {
          this.generateAccessToken();
        }
      } else if (error.response.data.code === 505) {
        // Handle 505
        Alert.alert(
          "New Update",
          "Please update your app to the latest version",
          [
            {
              text: "Update",
              onPress: () => {
                Linking.openURL("https://sirenchat.net/");
                // const storeUrl = Platform.select({
                //   ios: "https://apps.apple.com/app/",
                //   android:
                //     "https://play.google.com/store/apps/details?id=com.hiastro",
                // });
                // Linking.openURL(storeUrl!);
              },
            },
          ],
        );
      } else if (error.response.data.code === 404) {
        // Handle 404
        removeData("phonenumber");
        removeData("isOnboardingCompleted");
        disconnectSocket();
        removeData(asyncStorageKey.access_token);
        removeData(asyncStorageKey.refresh_token);
        NetworkManager.networkManagerInstance!.token = null;
      }

      error.response.data.code === 401 ||
      error.response.data.code === 505 ||
      error.response.data.code === 404 ||
      error.response.data.code === 2
        ? null
        : isIOS
        ? Alert.alert(errorMessage)
        : Utility.sharedInstance.showToast(errorMessage);
    } else {
      // error.message === "Network Error" || error.code === "ERR_NETWORK"
      //   ? Alert.alert("Network Error") //navigateToScreen(RouteNames.Error)
      //   : Alert.alert("Something Went Wrong");
    }
  }
}
