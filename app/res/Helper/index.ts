import { useCallback } from "react";
import { Dimensions, Keyboard, Platform, Share } from "react-native";
const { width, height } = Dimensions.get("window");
import { parsePhoneNumberFromString } from "libphonenumber-js";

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

export function splitNumber(fullNumber: any) {
  if (!fullNumber) return { countryCode: null, number: null };

  // Parse with libphonenumber-js
  const phone = parsePhoneNumberFromString(fullNumber);

  if (phone) {
    return {
      countryCode: `+${phone.countryCallingCode}`, // e.g. +91
      number: phone.nationalNumber, // e.g. 7981048243
    };
  }

  // fallback if parsing fails
  return { countryCode: null, number: fullNumber.replace(/\D/g, "") };
}

export function normalizeNumber(number: string, defaultCountryCode = "91") {
  if (!number) return null;
  let digits = number.replace(/\D/g, ""); // keep only digits

  if (digits.startsWith(defaultCountryCode) || digits.length > 10) {
    return "+" + digits;
  }
  if (digits.length === 10) {
    return "+" + defaultCountryCode + digits;
  }
  return "+" + digits;
}

// Helper: pick best number
export function getBestNumber(phoneNumbers: any[], defaultCountryCode = "91") {
  if (!phoneNumbers?.length) return null;

  const normalized = phoneNumbers.map((p) => ({
    label: p.label?.toLowerCase() || "other",
    number: normalizeNumber(p.number, defaultCountryCode),
  }));

  // dedupe
  const unique = normalized.filter(
    (v, i, arr) => arr.findIndex((t) => t.number === v.number) === i
  );

  // prefer mobile
  const mobile = unique.find(
    (p) => p.label.includes("mobile") || p.label.includes("other")
  );
  if (mobile) return mobile.number;

  return unique[0].number;
}

export function sendInvite(number: string, name: string) {
  Share.share({
    message: `Hey ${name}, join me on Siren app! Download here: https://play.google.com/store/apps/details?id=com.siren`,
  });
}
