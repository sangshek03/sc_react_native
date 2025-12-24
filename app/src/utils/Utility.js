import { Alert, NativeModules, Platform, ToastAndroid } from "react-native";
import Toast from "react-native-root-toast";
import RNFS from "react-native-fs";
import { isAndroid, isIOS, Logger } from "../../res/Helper";
import { PermissionsAndroid } from "react-native";
import messaging from "@react-native-firebase/messaging";
import keys, { MASTER_KEY } from "./keys";
import * as Keychain from "react-native-keychain";
import CryptoJS from "crypto-js";
import crypto from "react-native-quick-crypto";
import { Buffer } from "buffer";
import { ASSET_URL } from "../../res/Network/URL";
import { Linking } from "react-native";
import RNFetchBlob from "react-native-blob-util";
import { check, request, PERMISSIONS, RESULTS } from "react-native-permissions";

export default class Utility {
  static sharedInstance =
    Utility.sharedInstance == null ? new Utility() : Utility.sharedInstance;
  HOC = undefined;

  showToast(message) {
    if (Platform.OS === "ios") {
      let toast = Toast.show(message, {
        duration: Toast.durations.LONG,
        position: -50,
        shadow: true,
        animation: true,
        hideOnPress: true,
        containerStyle: {
          zIndex: 9999, // Ensure it appears above the modal
        },
        delay: 0,
        onShow: () => {},
        onShown: () => {},
        onHide: () => {},
        onHidden: () => {},
      });
      setTimeout(function () {
        Toast.hide(toast);
      }, 5000);
    } else {
      ToastAndroid.show(message, ToastAndroid.SHORT);
    }
  }

  validateMobileNumber = (fieldValue) => {
    const regEx = /^\d{7,9}$/;
    if (regEx.test(fieldValue)) {
      return true;
    } else {
      this.showToast("Please enter valid mobile number");
      return false;
    }
  };

  validatePassword = (password) => {
    const regEx =
      /^(?=.*?[A-Z])(?=.*?[a-z])(?=.*?[0-9])(?=.*?[!"#$%&'()*+,-./:;<=>?@\\[\]^_`{|}~]).{8,20}$/;
    if (regEx.test(password)) {
      return true;
    } else {
      this.showToast(
        "Password at least contain 8 characters, a capital alphabet,a lowercase alphabte, a number & a symbol"
      );
      return false;
    }
  };

  validateMobileNumberCode = (fieldValue) => {
    const regEx = /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,9}$/;

    if (regEx.test(fieldValue)) {
      return true;
    } else {
      this.showToast("Please enter valid mobile number");
      return false;
    }
  };

  validateEmptyField = (fieldValue, errorText) => {
    if (fieldValue == "") {
      this.showToast(errorText);
      return false;
    }
    return true;
  };

  validateRegex = (regex, text) => regex.test(text);

  validateEmailAddress = (email, msg) => {
    const regEx =
      /^([A-Za-z0-9\+_\-]+)(\.[a-z0-9\+_\-]+)*@([a-z0-9\-]+\.)+[a-z]{2,3}$/;
    if (!this.validateRegex(regEx, email)) {
      this.showToast(msg);
      return false;
    }
    return true;
  };

  validateNote = (fieldValue) => {
    const regEx = /^[a-zA-Z ]$/;
    if (regEx.test(fieldValue)) {
      return true;
    } else {
      this.showToast("Please enter valid note");
      return false;
    }
  };

  validateFullName = (fieldValue, msg) => {
    const regEx = /^[a-zA-Z .\-:/]{1,30}$/;
    if (regEx.test(fieldValue)) {
      return true;
    } else {
      this.showToast(msg);
      return false;
    }
  };

  static debounce(func, delay) {
    let timeout;
    return function (...args) {
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(() => {
        func.apply(this, args);
      }, delay);
    };
  }

  download = async (item, chatMessage) => {
    const { MediaStoreModule } = NativeModules;
    Logger.log("item", item);
    Logger.log("chatMessage", chatMessage);
    try {
      if (!item.message) return;

      // Extract filename from URL
      const url = `${ASSET_URL}${chatMessage}`;
      const rawFileName = url.split("/").pop();
      const fileName = rawFileName?.replace(/%20/g, "_"); // Remove all spaces from filename

      //const fileName = url.pathname.split("/").pop();
      Logger.log("fileName", fileName);
      if (!fileName) {
        Utility.sharedInstance.showToast("Could not get file name");
        return;
      }

      const sdkVersion = parseInt(Platform.Version);
      Logger.log("sdkVersion", sdkVersion);
      // Request storage permissions for Android
      if (isAndroid) {
        const isPermissionGranted = await requestAllPermissions();
        if (!isPermissionGranted) {
          return;
        }
      }
      // Determine file type based on item.type
      let subFolder = "other";

      if (item.messageType) {
        if (item.messageType === "image") {
          subFolder = "HiSiren Images";
        } else if (item.messageType === "video") {
          subFolder = "HiSiren Videos";
        } else if (item.messageType === "voice") {
          subFolder = "HiSiren Audio";
        } else if (item.messageType === "doc") {
          subFolder = "HiSiren Documents";
        }
      }
      const hiSirenFolder = Platform.select({
        ios: `${RNFS.DocumentDirectoryPath}/.HiSiren`,
        android:
          sdkVersion >= 33
            ? `${RNFS.ExternalDirectoryPath}/.HiSiren`
            : `${RNFS.ExternalStorageDirectoryPath}/.HiSiren`,
      });
      const getBasePath = (fileType) => {
        if (Platform.OS === "android") {
          switch (fileType) {
            case "image":
              return `${RNFS.PicturesDirectoryPath}/HiSiren`;
            case "video":
              return `${RNFS.MoviesDirectoryPath}/HiSiren`;
            case "voice":
              return `${RNFS.MusicDirectoryPath}/HiSiren`;

            default:
              return `${RNFS.DownloadDirectoryPath}/HiSiren`;
          }
        } else {
          return `${RNFS.DocumentDirectoryPath}/HiSiren/${fileType}`;
        }
      };
      const folderPath = getBasePath(item.type);

      // Create HiAstro folder path based on platform
      //const hiAstroFolder = folderPath;

      // Create HiAstro folder and subfolder
      try {
        //Create main folder
        // await RNFS.mkdir(hiSirenFolder);
        const subDir = `${hiSirenFolder}/${item.messageType.toLowerCase()}s`; // images, videos...

        // Create subfolder
        const subFolderPath = `${hiSirenFolder}/${subFolder}`;
        //await RNFS.mkdir(subDir);
        // Create hidden folder if not exists
        const folderExists = await RNFS.exists(hiSirenFolder);
        if (!folderExists) {
          await RNFS.mkdir(hiSirenFolder);
          // Create .nomedia for extra safety
          await RNFS.writeFile(`${hiSirenFolder}/.nomedia`, "", "utf8");
        }
        // Download to appropriate subfolder
        const localPath = `${hiSirenFolder}/${fileName}`;

        // Download the file
        //const localPath = `${RNFS.CachesDirectoryPath}/${fileName}`;

        const result = await RNFS.downloadFile({
          fromUrl: url,
          toFile: localPath,
        }).promise;
        Logger.log("Downloading to:", localPath);
        if (result.statusCode === 200) {
          // await MediaStoreModule.saveFileToMediaStore(
          //   localPath,
          //   fileName,
          //   "image"
          // );
          // console.log("Saved to MediaStore");
          // On Android, we need to scan the file to make it visible
          // if (isAndroid) {
          //   await RNFS.scanFile(localPath);
          // }
          //Utility.sharedInstance.showToast("Downloaded");
          //createNoMediaFile();
          return localPath;
        } else {
          Utility.sharedInstance.showToast("Failed to download");
          return;
        }
      } catch (error) {
        Logger.log("Error  downloading:", error);
        Utility.sharedInstance.showToast("Error downloading");
        return;
      }
    } catch (e) {
      Logger.log("Error in download function:", e);
      Utility.sharedInstance.showToast("Error downloading");
      return;
    }
  };

  saveToHiSiren = async (localUri, fileName, messageType) => {
    const sdkVersion = parseInt(Platform.Version);

    const baseDir = Platform.select({
      ios: `${RNFS.DocumentDirectoryPath}/.HiSiren`,
      android:
        sdkVersion >= 33
          ? `${RNFS.ExternalDirectoryPath}/.HiSiren`
          : `${RNFS.ExternalStorageDirectoryPath}/.HiSiren`,
    });
    const subDir = `${baseDir}/${"HiSiren " + messageType.toLowerCase()}s`; // images, videos...
    Logger.log("subDir", subDir);
    try {
      // make sure folders exist
      await RNFS.mkdir(subDir);

      const destPath = `${subDir}/${fileName}-${Date.now()}`;
      Logger.log("destPath", destPath);
      Logger.log("Copying file from:", localUri, "to:", destPath);

      //const data = await RNFetchBlob.fs.readFile(localUri, "base64");
      //await RNFS.writeFile(destPath, data, "base64");
      await RNFS.copyFile(localUri, destPath);
      Logger.log("File copied successfully to:", destPath);
      return destPath; // <- store this in Realm
    } catch (error) {
      Logger.log("Error in saveToHiSiren:", {
        error: error.message || error,
        stack: error.stack,
        localUri,
        destPath: `${subDir}/${fileName}`,
        fileName,
        messageType,
      });
      throw error; // Re-throw the error so it can be caught by the caller
    }
  };

  _checkPermission = async () => {
    try {
      const enabled = await messaging().hasPermission();
      Logger.log("enabled", enabled);
      if (enabled != -1 && enabled != 0) {
        await this.getToken();
      } else {
        await this.requestPermission();
        await this.requestAndroidNotificationPermission();
      }
    } catch (error) {
      Logger.log("Error in _checkPermission:", error);
    }
  };

  requestPermission = async () => {
    const authStatus = await messaging().requestPermission();
    const enabled =
      authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
      authStatus === messaging.AuthorizationStatus.PROVISIONAL;
    if (enabled) {
      await this.getToken();
    } else if (authStatus === messaging.AuthorizationStatus.DENIED) {
    }
  };
  requestAndroidNotificationPermission = async () => {
    if (Platform.OS === "android" && Platform.Version >= 33) {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        {
          title: "Notification Permission",
          message: "This app needs permission to show you notifications.",
          buttonPositive: "Allow",
          buttonNegative: "Deny",
        }
      );

      if (granted === PermissionsAndroid.RESULTS.GRANTED) {
        console.log("Notification permission granted");
        await this.getToken();
      } else {
        console.log("Notification permission denied");
      }
    }
  };

  getToken = async () => {
    let deviceToken = null;
    Logger.log("fcmtoken", keys.fcmtoken);
    if (keys.fcmtoken == "" || keys.fcmtoken == null) {
      deviceToken = await messaging().getToken();
      Logger.log(`Test 1 ==>${JSON.stringify(deviceToken)}`);
      keys.fcmtoken = deviceToken;
    } else {
      keys.fcmtoken = await messaging().getToken();
    }
  };
}

const { AllFilesPermission } = NativeModules;

export const requestAllPermissions = async () => {
  try {
    const sdkVersion = Platform.Version;

    // if (sdkVersion >= 33) {
    //   // For Android 13 and above
    //   const granted = await PermissionsAndroid.requestMultiple([
    //     PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES,
    //     PermissionsAndroid.PERMISSIONS.READ_MEDIA_VIDEO,
    //   ]);

    //   if (
    //     granted["android.permission.READ_MEDIA_IMAGES"] !==
    //       PermissionsAndroid.RESULTS.GRANTED ||
    //     granted["android.permission.READ_MEDIA_VIDEO"] !==
    //       PermissionsAndroid.RESULTS.GRANTED
    //   ) {
    //     Utility.sharedInstance.showToast(
    //       "Media permission denied. Please grant media permissions in settings."
    //     );
    //     return false;
    //   }

    //   console.log("Media permissions granted");
    // } else {
    //   // For Android 12 and below
    //   const granted = await PermissionsAndroid.requestMultiple([
    //     PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE,
    //     PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE, // Still required on older devices
    //   ]);

    //   if (
    //     granted[PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE] !==
    //     PermissionsAndroid.RESULTS.GRANTED
    //   ) {
    //     Utility.sharedInstance.showToast(
    //       "Storage permission denied. Please grant storage permissions in settings."
    //     );
    //     return false;
    //   }
    // }

    // Now check MANAGE_EXTERNAL_STORAGE (only for SDK >= 30)
    // if (sdkVersion >= 30) {
    //   const hasAllAccess = await AllFilesPermission.isPermissionGranted();
    //   if (!hasAllAccess) {
    //     Alert.alert(
    //       "All Files Access Required",
    //       "To manage media folders properly, please enable 'All Files Access' permission in settings.",
    //       [
    //         {
    //           text: "Cancel",
    //           style: "cancel",
    //           onPress: () => {},
    //         },
    //         {
    //           text: "Open Settings",
    //           onPress: () => AllFilesPermission.openPermissionSettings(),
    //         },
    //       ]
    //     );
    //     return false;
    //   }
    // }

    return true; // All required permissions granted
  } catch (err) {
    console.error("Permission request error:", err);
    Utility.sharedInstance.showToast(
      "Error requesting permissions. Please check app settings."
    );
    return false;
  }
};

export const addQueryParamsToUrl = (url, params) => {
  // If no parameters, return the URL as is
  if (!params || Object.keys(params).length === 0) {
    return url;
  }

  // Create an array of query string components from the params object
  const queryString = Object.keys(params)
    .map((key) => {
      // Encode the key and value to ensure special characters are handled
      return encodeURIComponent(key) + "=" + encodeURIComponent(params[key]);
    })
    .join("&"); // Join with '&' to form the complete query string

  // Check if the URL already contains a '?' (indicating it already has query parameters)
  if (url.includes("?")) {
    return `${url}&${queryString}`; // Append to existing query parameters
  } else {
    return `${url}?${queryString}`; // Add the query string after '?' if none exists
  }
};

export const createNoMediaFile = async (folderPath) => {
  try {
    const sdkVersion = parseInt(Platform.Version);
    const folderPath = Platform.select({
      ios: `${RNFS.DocumentDirectoryPath}`,
      android:
        sdkVersion >= 33
          ? `${RNFS.ExternalDirectoryPath}`
          : `${RNFS.ExternalStorageDirectoryPath}`,
    });
    Logger.log("Original folderPath:", folderPath);

    const parentPath = folderPath.substring(0, folderPath.lastIndexOf("/"));
    const folderName = "HiSiren"; //folderPath.substring(folderPath.lastIndexOf("/") + 1);
    const hiddenFolderPath = `${parentPath}/.${folderName}`;
    const visiblePath = `${folderPath}/${folderName}`;
    const hiddenPath = `${folderPath}/.${folderName}`;
    // If hidden folder already exists, skip rename
    const hiddenExists = await RNFS.exists(hiddenPath);
    if (hiddenExists) {
      console.log(`✅ Hidden folder already exists: ${hiddenPath}`);
    } else {
      const visibleExists = await RNFS.exists(visiblePath);
      if (visibleExists) {
        await RNFS.moveFile(visiblePath, hiddenPath);
        console.log(`✅ Folder renamed to hidden: ${hiddenPath}`);
      } else {
        // Folder doesn't exist — create hidden one
        await RNFS.mkdir(hiddenPath);
        console.log(`📁 Created new hidden folder: ${hiddenPath}`);
      }
    }
    // if (!exists) {
    //   Logger.log("Folder does not exist, creating hidden folder");
    //   await RNFS.mkdir(hiddenFolderPath);
    // } else {
    //   Logger.log("Renaming folder manually by copying");

    //   await RNFS.mkdir(hiddenFolderPath);

    //   const items = await RNFS.readDir(folderPath);
    //   for (const item of items) {
    //     const src = item.path;
    //     const dest = `${hiddenFolderPath}/${item.name}`;

    //     if (item.isFile()) {
    //       await RNFS.moveFile(src, dest);
    //     } else {
    //       Logger.log(`Skipping directory: ${item.name}`);
    //     }
    //   }

    //   await RNFS.unlink(folderPath);
    //   Logger.log("✅ Folder renamed to:", hiddenFolderPath);
    // }

    // .nomedia
    const noMediaPath = `${hiddenPath}/.nomedia`;
    const noMediaExists = await RNFS.exists(noMediaPath);
    if (!noMediaExists) {
      await RNFS.writeFile(noMediaPath, "", "utf8");
      Logger.log("📝 .nomedia created at:", noMediaPath);
    } else {
      Logger.log(".nomedia already exists");
    }
    if (Platform.OS === "android") {
      NativeModules.MediaScanner.scanFile(hiddenPath, null);
      Logger.log("📡 .nomedia scanned");
    }
    return hiddenPath;
  } catch (error) {
    Logger.log("❌ Error hiding media folder:", error);
  }
};

export const deleteHiAstroFolders = async () => {
  if (Platform.OS !== "android") return;

  const sdkVersion = parseInt(Platform.Version);
  const hiAstroFolder = Platform.select({
    ios: `${RNFS.DocumentDirectoryPath}/HiSiren`,
    android:
      sdkVersion >= 33
        ? `${RNFS.ExternalDirectoryPath}/HiSiren`
        : `${RNFS.ExternalStorageDirectoryPath}/HiSiren`,
  });
  const exists = await RNFS.exists(hiAstroFolder);
  if (exists) {
    await RNFS.unlink(hiAstroFolder);
    //await createNoMediaFile(hiAstroFolder);
  }
  // for (const type in basePaths) {
  //   const path = basePaths[type];
  //   const exists = await RNFS.exists(path);
  //   if (exists) {
  //     await createNoMediaFile(path);
  //   }
  // }
};

export const unhideHiAstroFolders = async () => {
  if (Platform.OS !== "android") return;

  const sdkVersion = parseInt(Platform.Version);
  const hiAstroFolder = Platform.select({
    ios: `${RNFS.DocumentDirectoryPath}/HiSiren`,
    android:
      sdkVersion >= 33
        ? `${RNFS.ExternalDirectoryPath}/.HiSiren`
        : `${RNFS.ExternalStorageDirectoryPath}/.HiSiren`,
  });
  unhideMediaFolder(hiAstroFolder);
  // const noMediaPath = `${hiAstroFolder}/.nomedia`;
  // const exists = await RNFS.exists(noMediaPath);
  // if (exists) {
  //   unhideMediaFolder(hiAstroFolder);
  //   // await RNFS.unlink(noMediaPath);
  //   // if (Platform.OS === "android") {
  //   //   NativeModules.MediaScanner.scanFile(hiAstroFolder, null);
  //   //   Logger.log("file scanned");
  //   // }
  // }

  const basePaths = {
    image: `${RNFS.PicturesDirectoryPath}/HiAstro`,
    video: `${RNFS.MoviesDirectoryPath}/HiAstro`,
    audio: `${RNFS.MusicDirectoryPath}/HiAstro`,
    document: `${RNFS.DownloadDirectoryPath}/HiAstro`,
  };

  // for (const type in basePaths) {
  //   const noMediaPath = `${basePaths[type]}/.nomedia`;
  //   const exists = await RNFS.exists(noMediaPath);
  //   if (exists) {
  //     await RNFS.unlink(noMediaPath);
  //     if (Platform.OS === "android") {
  //       NativeModules.MediaScanner.scanFile(basePaths[type], null);
  //       Logger.log("file scanned");
  //     }
  //   }
  // }
};

const moveDirectory = async (sourceDir, destDir) => {
  const exists = await RNFS.exists(sourceDir);
  if (!exists) throw new Error("Source directory does not exist");

  const destExists = await RNFS.exists(destDir);
  if (!destExists) await RNFS.mkdir(destDir);

  const items = await RNFS.readDir(sourceDir);
  for (const item of items) {
    const sourcePath = item.path;
    const destPath = `${destDir}/${item.name}`;

    if (item.isDirectory()) {
      await moveDirectory(sourcePath, destPath);
    } else {
      await RNFS.moveFile(sourcePath, destPath);
    }
  }

  // Remove the source folder after move
  await RNFS.unlink(sourceDir);
};

const scanMediaFilesRecursively = async (dirPath) => {
  const items = await RNFS.readDir(dirPath);

  for (const item of items) {
    if (item.isDirectory()) {
      await scanMediaFilesRecursively(item.path); // recursive scan
    } else {
      NativeModules.MediaScanner.scanFile(item.path, null);
    }
  }

  // Also scan the folder itself (important for gallery apps to reflect folder)
  NativeModules.MediaScanner.scanFile(dirPath, null);
};

const unhideMediaFolder = async (hiddenFolderPath) => {
  try {
    Logger.log("Hidden folder path:", hiddenFolderPath);

    const parentPath = hiddenFolderPath.substring(
      0,
      hiddenFolderPath.lastIndexOf("/")
    );
    const folderName = hiddenFolderPath.substring(
      hiddenFolderPath.lastIndexOf("/") + 1
    );

    if (!folderName.startsWith(".")) {
      Logger.log("❌ Not a hidden folder:", hiddenFolderPath);
      return;
    }

    const visibleFolderPath = `${parentPath}/${folderName.substring(1)}`;
    const exists = await RNFS.exists(hiddenFolderPath);
    if (exists) {
      // 🔁 1. Remove .nomedia if it exists
      const noMediaPath = `${hiddenFolderPath}/.nomedia`;
      const noMediaExists = await RNFS.exists(noMediaPath);
      if (noMediaExists) {
        await RNFS.unlink(noMediaPath);
        Logger.log("✅ .nomedia removed");
      }

      // ✅ 2. Rename folder back
      await RNFS.moveFile(hiddenFolderPath, visibleFolderPath);

      //await moveDirectory(hiddenFolderPath, visibleFolderPath);
      Logger.log("✅ Folder renamed back:", visibleFolderPath);

      // 🔄 3. Recursively scan all media files
      await scanMediaFilesRecursively(visibleFolderPath);
      Logger.log("✅ Media scan complete");
    } else {
      Logger.log("❌ Folder does not exist");
    }
  } catch (error) {
    Logger.log("❌ Error unhiding media folder:", error);
  }
};

export const hideFolder = async () => {
  try {
    if (Platform.OS !== "android") return;

    const sdkVersion = parseInt(Platform.Version);
    const hiSirenFolder = Platform.select({
      ios: `${RNFS.DocumentDirectoryPath}/HiSiren`,
      android:
        sdkVersion >= 33
          ? `${RNFS.ExternalDirectoryPath}/HiSiren`
          : `${RNFS.ExternalStorageDirectoryPath}/HiSiren`,
    });
    // Build full path — using external storage (e.g., /storage/emulated/0/HiSiren)
    const folderPath = hiSirenFolder;
    const noMediaPath = `${folderPath}/.nomedia`;

    // Ensure folder exists
    const exists = await RNFS.exists(folderPath);
    if (!exists) {
      await RNFS.mkdir(folderPath);
    }

    // Create .nomedia file
    const fileExists = await RNFS.exists(noMediaPath);
    if (!fileExists) {
      await RNFS.writeFile(noMediaPath, "", "utf8");
      console.log(`Folder hidden: ${folderPath}`);
    } else {
      console.log(`Folder already hidden: ${folderPath}`);
    }

    return true;
  } catch (error) {
    console.log("❌ Error hiding folder:", error);
    return false;
  }
};

export function generateRandomIV() {
  return crypto.randomBytes(16); // 16 bytes for AES IV
}

export async function saveMasterKey() {
  Logger.log("saveMasterKey", MASTER_KEY);
  await Keychain.setGenericPassword("masterKey", MASTER_KEY, {
    service: "com.hiastro.masterkey",
    accessible: Keychain.ACCESSIBLE.ALWAYS_THIS_DEVICE_ONLY,
  });
}

export async function getMasterKey() {
  const credentials = await Keychain.getGenericPassword({
    service: "com.hiastro.masterkey",
  });

  if (credentials) {
    return credentials.password; // your master key
  }
  throw new Error("Master key not found");
}

export function deriveAesKey(chatEncryptId) {
  // HMAC-SHA256(masterKey, chatEncryptId)
  const hmac = crypto.createHmac("sha256", Buffer.from(MASTER_KEY, "utf8"));
  Logger.log("hmac", hmac);
  hmac.update(chatEncryptId);
  return hmac.digest(); // Buffer length 32 (OK for AES-256)
}

export async function encryptChatMessage(message, key) {
  Logger.log("key", key);
  const iv = CryptoJS.lib.WordArray.random(16);

  // Encrypt with AES-CBC + PKCS7 padding
  const encrypted = CryptoJS.AES.encrypt(message, key, {
    iv: iv,
    mode: CryptoJS.mode.CBC,
    padding: CryptoJS.pad.Pkcs7,
  });

  return {
    iv: CryptoJS.enc.Base64.stringify(iv),
    ciphertext: encrypted.ciphertext.toString(CryptoJS.enc.Base64),
  };
}

export async function decryptChatMessage(message, key) {
  const keyBuffer = crypto.createHash("sha256").update(key).digest(); // Always 32 bytes

  const decipher = crypto.createDecipheriv(
    "aes-256-cbc",
    keyBuffer,
    generateRandomIV()
  );
  let decrypted = decipher.update(message, "base64", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}

export async function decryptChatKey(key) {
  Logger.log("key", key);
  const masterKey = await getMasterKey();
  const bytes = CryptoJS.AES.decrypt(key, masterKey);
  return bytes.toString(CryptoJS.enc.Utf8);
}

function base64ToArrayBuffer(base64) {
  const binaryString = global.atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes.buffer;
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000; // Avoid call stack overflow for large buffers
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return global.btoa(binary);
}

export function encryptMessageWithChatKey(plainText, aesKeyBuffer) {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv("aes-256-cbc", aesKeyBuffer);

  let encrypted = cipher.update(plainText, "utf8", "base64");
  encrypted += cipher.final("base64");

  return {
    iv: arrayBufferToBase64(iv), // store as base64
    ciphertext: encrypted,
  };
}

export function decryptMessageWithChatKey(ciphertext, ivBase64, aesKeyBuffer) {
  const iv = new Uint8Array(base64ToArrayBuffer(ivBase64));

  const decipher = crypto.createDecipheriv("aes-256-cbc", aesKeyBuffer, iv);
  let decrypted = decipher.update(ciphertext, "base64", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
}

export function encrypt(text, key) {
  try {
    Logger.log("encrypt text", text, key);
    const iv = crypto.randomBytes(16);
    const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);
    let encrypted = cipher.update(text, "utf8", "hex");
    encrypted += cipher.final("hex");
    // Return iv + encrypted data (needed for decryption)
    return iv.toString("hex") + ":" + encrypted;
  } catch (error) {
    Logger.log("encrypt error", error);
    return text;
  }
}

export function decrypt(encryptedText, key) {
  const [ivHex, encrypted] = encryptedText.split(":");
  const ivBuffer = Buffer.from(ivHex, "hex");
  const decipher = crypto.createDecipheriv("aes-256-cbc", key, ivBuffer);
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}

export function MasterDecrypt(encryptedText) {
  const [ivHex, encrypted] = encryptedText.split(":");
  const ivBuffer = Buffer.from(ivHex, "hex");
  const decipher = crypto.createDecipheriv("aes-256-cbc", MASTER_KEY, ivBuffer);
  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");
  return decrypted;
}

export async function requestContactsPermission() {
  if (isAndroid) {
    // 1️⃣ Check current status first
    const status = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.READ_CONTACTS
    );
    if (status) return true; // already granted

    // 2️⃣ Request it
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.READ_CONTACTS
    );
    // Request READ_PHONE_STATE permission
    const phoneStateGranted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE
    );

    if (
      result === PermissionsAndroid.RESULTS.GRANTED &&
      phoneStateGranted === PermissionsAndroid.RESULTS.GRANTED
    ) {
      return true;
    }

    // 3️⃣ If denied, handle “never ask again” vs normal deny
    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      Alert.alert(
        "Permission Needed",
        "Please enable contacts permission in Settings to continue.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Open Settings", onPress: () => Linking.openSettings() },
        ]
      );
      return false;
    }

    // 4️⃣ Normal deny: you can ask again later
    return false;
  } else {
    // iOS
    const result = await check(PERMISSIONS.IOS.CONTACTS);

    if (result === RESULTS.GRANTED) return true;

    const requestResult = await request(PERMISSIONS.IOS.CONTACTS);

    if (requestResult === RESULTS.GRANTED) return true;

    if (requestResult === RESULTS.BLOCKED) {
      Alert.alert(
        "Permission Needed",
        "Please enable Contacts permission in Settings to continue.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Open Settings", onPress: () => Linking.openSettings() },
        ]
      );
    }

    return false;
  }
}
