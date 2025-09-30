import { useState } from "react";
import axios from "axios";
import { Platform } from "react-native";
import { Logger } from "../Helper";
import { BASE_URL, PRESIGN_URL } from "../Network/URL";
import NetworkManager from "../Network/NetworkManager";
import RNFS from "react-native-fs";
import Utility from "../../src/utils/Utility";
import RNBlobUtil from "react-native-blob-util";

interface UploadOptions {
  groupName?: string;
  mediaType: "images" | "videos" | "documents" | "audios";
  type: "single" | "double" | "group" | "profle-image";
  userId?: string;
  fileName: string;
  fileType: string;
  fileUri: string;
  roomId?: string;
}
let upload_Url = "";
export const useChatUpload = () => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);

  const uploadChatMedia = async (
    options: UploadOptions
  ): Promise<string | null> => {
    //setIsUploading(true);
    //setUploadError(null);
    //setUploadedUrl(null);

    try {
      const payload = {
        mediaType: options.mediaType,
        type: options.type,
        roomId: options.roomId,
        fileName: options.fileName,
        fileType: options.fileType,
      };
      Logger.log("payload", payload);
      Logger.log("BASE_URL + PRESIGN_URL", BASE_URL + PRESIGN_URL);
      const presignRes = await NetworkManager.networkManagerInstance?.post(
        BASE_URL + PRESIGN_URL,
        payload,
        false
      );
      Logger.log("presignRes", presignRes);
      const { signedUrl } = presignRes?.pre_signedUrl ?? {};

      if (!signedUrl) {
        //Utility.sharedInstance.HOC.showHideProgressBar(false);
        throw new Error("Invalid presigned URL response");
      }
      // 2️⃣ Upload file using RNBlobUtil
      await RNBlobUtil.fetch(
        "PUT",
        signedUrl,
        {
          "Content-Type": options.fileType,
        },
        RNBlobUtil.wrap(options.fileUri)
      );
      // const fileData = {
      //   uri: options.fileUri,
      //   type: options.fileType,
      //   name: options.fileName,
      // };

      // const fileBlob = {
      //   uri: fileData.uri,
      //   type: fileData.type,
      //   name: fileData.name,
      // };

      //const file = await fetch(fileBlob.uri);
      //const blob = await file.blob();
      // Logger.log("options.fileUri", options.fileUri);
      // const base64Data = await RNFS.readFile(options.fileUri, "base64");

      // // Convert base64 to blob-like format for fetch
      // const binary = atob(base64Data); // decode base64 to binary
      // const len = binary.length;
      // const buffer = new Uint8Array(len);
      // for (let i = 0; i < len; i++) {
      //   buffer[i] = binary.charCodeAt(i);
      // }

      // const uploadRes = await axios.put(signedUrl, buffer, {
      //   headers: {
      //     "Content-Type": options.fileType,
      //   },
      // });
      //Logger.log("uploadRes", uploadRes);
      const baseUrl = signedUrl.split("?")[0];
      let pathAfterCom = baseUrl.split(".com")[1];
      upload_Url = pathAfterCom;
      //setUploadedUrl(pathAfterCom);
      //Utility.sharedInstance.HOC.showHideProgressBar(false);
      // if (uploadRes?.status === 200) {
      // }
      const finalPath = signedUrl.split("?")[0].split(".com")[1];
      return finalPath;
      return upload_Url;
    } catch (error: any) {
      console.log("Image Upload Error:", error);
      //setUploadError(error.message || "Upload failed");
      Utility.sharedInstance.HOC.showHideProgressBar(false);
      return null;
    } finally {
      Utility.sharedInstance.HOC.showHideProgressBar(false);
      //setIsUploading(false);
    }
  };

  return {
    uploadChatMedia,
    isUploading,
    uploadError,
    uploadedUrl,
    upload_Url,
  };
};
