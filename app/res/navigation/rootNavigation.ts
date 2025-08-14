import { createRef } from "react";
import {
  CommonActions,
  NavigationContainerRef,
} from "@react-navigation/native";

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
