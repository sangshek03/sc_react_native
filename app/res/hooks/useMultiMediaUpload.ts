import { useState } from "react";
import axios from "axios";
import { Platform } from "react-native";
import { Logger } from "../Helper";
import { BASE_URL, PRESIGN_URL } from "../Network/URL";
import NetworkManager from "../Network/NetworkManager";
import RNFS from "react-native-fs";
import Utility from "../../src/utils/Utility";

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
export const useMultiMediaUpload = () => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadedMedia, setUploadedMedia] = useState<
    { url: string; mediaType: string }[]
  >([]);

  const uploadChatMedia = async (
    options: UploadOptions
  ): Promise<{ url: string; mediaType: string } | null> => {
    try {
      const payload = {
        mediaType: options.mediaType,
        type: options.type,
        roomId: options.roomId,
        fileName: options.fileName,
        fileType: options.fileType,
      };

      const presignRes = await NetworkManager.networkManagerInstance?.post(
        BASE_URL + PRESIGN_URL,
        payload,
        false
      );

      const { signedUrl } = presignRes?.pre_signedUrl ?? {};
      if (!signedUrl) throw new Error("Invalid presigned URL response");

      // Read file
      const base64Data = await RNFS.readFile(options.fileUri, "base64");
      const binary = atob(base64Data);
      const buffer = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) buffer[i] = binary.charCodeAt(i);

      const uploadRes = await axios.put(signedUrl, buffer, {
        headers: { "Content-Type": options.fileType },
      });

      if (uploadRes?.status === 200) {
        const baseUrl = signedUrl.split("?")[0];
        const filePath = baseUrl.split(".com")[1]; // path after .com

        return { url: filePath, mediaType: options.mediaType };
      }
      return null;
    } catch (err: any) {
      setUploadError(err.message || "Upload failed");
      return null;
    }
  };

  // 🔹 Sequential uploads
  const uploadMultipleChatMediaSequential = async (
    files: UploadOptions[],
    onProgress?: (
      index: number,
      result: { url: string; mediaType: string } | null
    ) => void
  ): Promise<{ url: string; mediaType: string }[]> => {
    setIsUploading(true);
    setUploadError(null);
    setUploadedMedia([]);

    const results: { url: string; mediaType: string }[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const result = await uploadChatMedia(files[i]);
        if (result) {
          results.push(result);
          setUploadedMedia((prev) => [...prev, result]);
        }
        // 🔹 Notify UI about current progress
        if (onProgress) onProgress(i, result);
      }
      return results;
    } catch (err: any) {
      setUploadError(err.message || "Sequential upload failed");
      return results;
    } finally {
      setIsUploading(false);
    }
  };

  return {
    uploadChatMedia,
    uploadMultipleChatMediaSequential,
    isUploading,
    uploadError,
    uploadedMedia,
  };
};
