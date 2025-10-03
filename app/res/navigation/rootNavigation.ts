import { createRef } from "react";
import {
  CommonActions,
  NavigationContainerRef,
} from "@react-navigation/native";
import { Logger } from "../Helper";
import { RouteNames } from "./routenames";
import { removeData, saveData } from "../../src/utils/storage";

export const navigationRef = createRef<NavigationContainerRef<any>>();
export const routeNameRef = createRef<string>();

export const navigate = (name: string, params?: object): void => {
  navigationRef?.current?.navigate(name, params);
};

export const navigateToScreen = (name: string, param?: object): void => {
  navigationRef?.current?.dispatch(
    CommonActions.navigate({
      name,
      params: param,
    })
  );
};

export const navigateToInsideScreen = (
  name: string,
  screen: string,
  param?: object
): void => {
  navigationRef?.current?.dispatch(
    CommonActions.navigate({
      name,
      params: {
        screen,
        ...param,
      },
    })
  );
};

export const reset = (name: string, param?: object): void => {
  navigationRef?.current?.dispatch(
    CommonActions.reset({
      index: 0,
      routes: [
        {
          name: name,
          params: param,
        },
      ],
    })
  );
};

export const _navigationOnTap = (remoteMessage: any): void => {
  Logger.log("aftertap", remoteMessage);
  if (remoteMessage?.data?.roomId) {
    const details = {
      senderName: remoteMessage?.data?.sender_name,
      receiverName: remoteMessage?.data?.receiverName,
      image: remoteMessage?.data?.image,
      phoneNumber: remoteMessage?.data?.sender_phoneNumber,
      isGroup: remoteMessage?.data?.isGroup == "true" ? true : false,
      onlineStatus: remoteMessage?.data?.onlineStatus == "true" ? true : false,
      _id: remoteMessage?.data?.sendBy,
    };
    removeData("localRoomData");
    navigate(RouteNames.chatmessages, {
      chat_encryptedId: remoteMessage?.data?.chatkeyId,
      roomId: remoteMessage?.data?.roomId,
      userId: remoteMessage?.data?.receiverId,
      participantDetails: details,
    });
  } else {
    navigate(RouteNames.notification);
  }
};
