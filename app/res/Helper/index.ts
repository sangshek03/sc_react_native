import { useCallback } from "react";
import { Dimensions, Keyboard, Platform, Share } from "react-native";
const { width, height } = Dimensions.get("window");
import { parsePhoneNumberFromString } from "libphonenumber-js";
import { PDFDocument } from "pdf-lib";
import RNFS from "react-native-fs";
import BlobUtil from "react-native-blob-util";
import Contacts from "react-native-contacts";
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

export const getDocumentMeta = async (uri: string) => {
  let filePath = uri;
  // Case 1: Remote URL (download first)
  if (uri.startsWith("http")) {
    const dest = `${RNFS.CachesDirectoryPath}/temp_${Date.now()}.pdf`;
    await BlobUtil.config({ path: dest }).fetch("GET", uri);
    filePath = dest;
  }

  // Case 2: content:// URI (copy first)
  else if (uri.startsWith("content://")) {
    const dest = `${RNFS.CachesDirectoryPath}/temp_${Date.now()}.pdf`;
    await BlobUtil.fs.cp(uri, dest);
    filePath = dest;
  }

  // Now filePath is a real path
  const file = await RNFS.readFile(filePath, "base64");
  const pdfDoc = await PDFDocument.load(Buffer.from(file, "base64"));

  const stat = await RNFS.stat(filePath);
  const sizeInMB = (stat.size / (1024 * 1024)).toFixed(2);

  return {
    pageCount: pdfDoc.getPageCount(),
    size: sizeInMB,
    path: filePath,
  };
};

export const downloadDocs = async (remoteUrl: string, fileName: string) => {
  const localPath = `${RNFS.CachesDirectoryPath}/${fileName}`;

  const res = await RNFS.downloadFile({
    fromUrl: remoteUrl,
    toFile: localPath,
  }).promise;

  if (res.statusCode === 200) {
    return localPath;
  }
  throw new Error("Download failed");
};

export const getMimeType = (filename: string): string => {
  const extension = filename.split(".").pop()?.toLowerCase();

  const mimeTypes: Record<string, string> = {
    pdf: "application/pdf",
    doc: "application/msword",
    docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    xls: "application/vnd.ms-excel",
    xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ppt: "application/vnd.ms-powerpoint",
    pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    txt: "text/plain",
    csv: "text/csv",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    mp4: "video/mp4",
    mp3: "audio/mpeg",
  };

  return mimeTypes[extension || ""] || "application/octet-stream";
};

export const formatTime = (milliseconds: number) => {
  const totalSeconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
};

export const toBoolean = (value: any): boolean => {
  if (typeof value === "string") {
    return value.toLowerCase() === "true";
  }
  return Boolean(value);
};

export const compareDeviceWithServerTime = (serverTime: number): number => {
  // Normalize server time (if seconds → convert to ms)
  if (serverTime < 1e12) {
    serverTime = serverTime * 1000;
  }

  const deviceTime = Date.now(); // current device time in ms
  const diff = deviceTime - serverTime;

  return diff; // +ve → device ahead, -ve → device behind
};

// Contact name cache to avoid repeated lookups
const contactNameCache: Record<string, string> = {};

/**
 * Get contact name from phone number with caching
 * @param phoneNumber - The phone number to look up
 * @param getData - Function to get stored data (from storage utility)
 * @param Contacts - React Native Contacts library
 * @returns Promise<string> - The contact name or phone number if not found
 */
export const getContactName = async (
  phoneNumber: string,
  getData: (key: string) => Promise<string | null>
): Promise<string> => {
  if (!phoneNumber) return phoneNumber;

  const key = phoneNumber?.replace("+91", "");

  // // Return cached result if available
  // if (contactNameCache[key]) {
  //   return contactNameCache[key];
  // }

  const hasContactsPermission = await getData("hasContactsPermission");
  Logger.log("hasContactsPermission", hasContactsPermission);

  if (hasContactsPermission !== "true") {
    contactNameCache[key] = key;
    return key;
  }

  try {
    const results = await Contacts.getContactsByPhoneNumber(key);
    Logger.log("results", results);
    const found = results?.[0]?.displayName ?? key;
    contactNameCache[key] = found;
    Logger.log("found", contactNameCache);
    return contactNameCache[key];
  } catch (error) {
    console.error("Error fetching contact name:", error);
    contactNameCache[key] = key;
    return key;
  }
};

/**
 * Clear the contact name cache
 */
export const clearContactNameCache = (): void => {
  Object.keys(contactNameCache).forEach((key) => delete contactNameCache[key]);
};

import { AppState } from "react-native";

let currentAppState = AppState.currentState;

AppState.addEventListener("change", (nextState) => {
  currentAppState = nextState;
});

export const getAppState = () => currentAppState;
