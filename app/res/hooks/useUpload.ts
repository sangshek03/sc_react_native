import { useState } from "react";
import axios from "axios";
import { Platform } from "react-native";
import { Logger } from "../Helper";
import { BASE_URL, PRESIGN_URL } from "../Network/URL";
import NetworkManager from "../Network/NetworkManager";
import RNFS from "react-native-fs";
import Utility from "../../src/utils/Utility";

const BASE_API_URL =
  "https://48a8f7d30696.ngrok-free.app/api/v1/common/list/generatePresignedUrl";

interface UploadOptions {
  groupName?: string;
  mediaType: "image" | "video";
  type: "single" | "double" | "group" | "profle-image";
  userId?: string;
  fileName: string;
  fileType: string;
  fileUri: string;
  roomId?: string;
}
let upload_Url = "";
export const useUpload = () => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);

  const uploadImage = async (
    options: UploadOptions
  ): Promise<string | null> => {
    setIsUploading(true);
    setUploadError(null);
    setUploadedUrl(null);

    try {
      const payload = {
        mediaType: options.mediaType,
        type: options.type,

        fileName: options.fileName,
        fileType: options.fileType,
      };
      Logger.log("payload", payload);
      Logger.log("BASE_URL + PRESIGN_URL", BASE_URL + PRESIGN_URL);
      const presignRes = await NetworkManager.networkManagerInstance?.post(
        BASE_URL + PRESIGN_URL,
        payload
      );
      Logger.log("presignRes", presignRes);
      const { signedUrl } = presignRes?.pre_signedUrl ?? {};

      if (!signedUrl) {
        throw new Error("Invalid presigned URL response");
      }
      Utility.sharedInstance.HOC.showHideProgressBar(true);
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
      const base64Data = await RNFS.readFile(options.fileUri, "base64");

      // Convert base64 to blob-like format for fetch
      const binary = atob(base64Data); // decode base64 to binary
      const len = binary.length;
      const buffer = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        buffer[i] = binary.charCodeAt(i);
      }
      Utility.sharedInstance.HOC.showHideProgressBar(true);
      const uploadRes = await axios.put(signedUrl, buffer, {
        headers: {
          "Content-Type": options.fileType,
        },
      });
      Logger.log("uploadRes", uploadRes);
      const baseUrl = signedUrl.split("?")[0];
      let pathAfterCom = baseUrl.split(".com")[1];

      setUploadedUrl(pathAfterCom);
      upload_Url = pathAfterCom;
      if (uploadRes?.status === 200) {
        Utility.sharedInstance.HOC.showHideProgressBar(false);
      }
      return upload_Url;
    } catch (error: any) {
      Utility.sharedInstance.HOC.showHideProgressBar(false);

      console.log("Image Upload Error:", error);
      setUploadError(error.message || "Upload failed");
      return null;
    } finally {
      Utility.sharedInstance.HOC.showHideProgressBar(false);

      setIsUploading(false);
    }
  };

  return {
    uploadImage,
    isUploading,
    uploadError,
    uploadedUrl,
    upload_Url,
  };
};
