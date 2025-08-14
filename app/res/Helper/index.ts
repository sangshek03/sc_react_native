import { useCallback } from "react";
import { Dimensions, Keyboard, Platform } from "react-native";
const { width, height } = Dimensions.get("window");

const isLogEnabled: boolean = true;

export const isIOS: boolean = Platform.OS === "ios";

export const isAndroid: boolean = Platform.OS === "android";

export const dismissKeyboard = (): void => Keyboard.dismiss();

export const Logger = {
  log: (...args: any[]): void => {
    if (isLogEnabled) console.log(...args);
  },
};

export const phoneWidth: number = width;
export const phoeHeight: number = height;

// Format date to DD-MM-YYYY for display
export const formatDisplayDate = (dateString: string) => {
  if (!dateString) return "";
  const parts = dateString.split("T")[0].split("-");
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}-${month}-${year}`;
  }
  return "";
};

// Format date to YYYY-MM-DD for backend
export const formatBackendDate = (dateString: string) => {
  if (!dateString) return "";
  const [day, month, year] = dateString.split("-");
  if (day && month && year) {
    return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
  }
  return "";
};
