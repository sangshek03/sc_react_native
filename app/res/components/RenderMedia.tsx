import { Alert, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import React, { useContext, useState } from "react";
import { ASSET_URL } from "../Network/URL";
import { ThemeContext } from "../Theme/ThemeContext";
import { apptheme } from "../Theme/theme";
import Document from "../assets/svg/document.svg";
import Video from "../assets/svg/video.svg";
import { decrypt } from "../../src/utils/Utility";
import useStore from "../../src/zustand/store";
import { AppView, AppText, AppFastImage } from "./commonComponents";
import { getMimeType, Logger } from "../Helper";
import { Dimensions } from "react-native";
import FastImage from "react-native-fast-image";
import Preview from "./Preview";
import VideoPlayer from "../../src/screens/VideoPlayer";
import PlayIcon from "../assets/svg/playicon.svg";
import DocumentMessage from "./DocumentMessage";
import { viewDocument } from "@react-native-documents/viewer";
const ITEM_MARGIN = 6;
const ITEM_SIZE = (Dimensions.get("window").width - ITEM_MARGIN * 8) / 3;
const RenderMedia = (item: any) => {
  Logger.log("item", item);
  const { message, messageType, isDownloaded, media_name } = item?.item;
  const { chatKey, user } = useStore();
  const theme = useContext(ThemeContext);
  const decryptedMessage = decrypt(message, chatKey);
  const [previewVisible, setPreviewVisible] = useState(false);
  const [previewImage, setPreviewImage] = useState("");
  const [fileType, setFileType] = useState("");
  const [fullscreen, setFullscreen] = useState(false);
  const [controls, setControls] = useState(false);
  // Determine the correct media path based on download status
  const getMediaPath = () => {
    if (isDownloaded) {
      // For downloaded media, use local file path
      return item?.item?.senderId == user?._id
        ? `${decryptedMessage}`
        : `file:///${decryptedMessage}`;
    } else {
      // For non-downloaded media, use server URL
      return `${ASSET_URL}${decryptedMessage}`;
    }
  };

  const mediaPath = getMediaPath();
  Logger.log("mediaPath", mediaPath);
  const viewDoc = async (uri: string) => {
    // const localPath = await downloadDocs(uri, name || "");
    const mimeType = getMimeType(media_name || "");
    viewDocument({
      uri: `${uri}`,
      mimeType: mimeType,
    }).catch((error) => {
      //Logger.log("errr", error);
      Alert.alert(
        "No App Found",
        "You don't have an app installed to open this file type."
      );
    });
  };
  return (
    <>
      <AppView style={{ ...styles.card, backgroundColor: theme.colorF9 }}>
        {messageType === "image" && (
          <TouchableOpacity
            onPress={() => {
              setPreviewVisible(true);
              setPreviewImage(mediaPath);
              setFileType("image");
            }}
            style={{ width: ITEM_SIZE, height: ITEM_SIZE }}
          >
            <AppFastImage
              source={{
                uri: mediaPath,
                cache: isDownloaded
                  ? FastImage.cacheControl.immutable
                  : FastImage.cacheControl.web,
              }}
              style={{
                width: "100%",
                height: "100%",
              }}
            />
          </TouchableOpacity>
        )}
        {messageType === "doc" && (
          <TouchableOpacity
            style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
            onPress={() => viewDoc(mediaPath)}
          >
            <Document width={40} height={40} />
            <AppView
              style={{
                ...styles.docTextContainer,
                backgroundColor: "#190C2F0F",
              }}
            >
              <AppText numberOfLines={1} style={styles.docText}>
                {media_name}
              </AppText>
            </AppView>
          </TouchableOpacity>
        )}
        {messageType === "video" && (
          <AppView
            style={{
              width: ITEM_SIZE,
              height: ITEM_SIZE,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <TouchableOpacity
              onPress={() => {
                setFullscreen(!fullscreen);
                setControls(!controls);
              }}
              style={{
                position: "absolute",
                top: 0,
                right: 0,
                bottom: 0,
                zIndex: 1,
                left: 0,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <PlayIcon />
            </TouchableOpacity>
            <VideoPlayer
              background={mediaPath}
              fullscreen={fullscreen}
              paused={true}
              controls={controls}
            />
            {/* <Video width={40} height={40} />
            <AppView
              style={{
                backgroundColor: "#190C2F0F",
                position: "absolute",
                width: "100%",
                height: 20,
                bottom: 0,
              }}
            />
            <Video
              width={14}
              height={14}
              style={{ position: "absolute", bottom: 3, left: 6 }}
            />
            <AppText style={styles.duration}>{item.duration}</AppText> */}
          </AppView>
        )}
      </AppView>
      <Preview
        visible={previewVisible}
        imageUri={previewImage}
        type={fileType || ""}
        isChatMessage={false}
        onClose={() => setPreviewVisible(false)}
        onSend={() => {}}
      />
    </>
  );
};

export default RenderMedia;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  mediaContainer: {
    flex: 1,
    padding: 8,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
    paddingHorizontal: 16,
    marginTop: 16,
  },
  count: {
    fontSize: 16,
    fontWeight: "500",
    color: "#6A6476",
  },
  list: {
    paddingBottom: 20,
    paddingHorizontal: 10,
  },
  card: {
    flex: 1,
    width: ITEM_SIZE,
    height: ITEM_SIZE,
    margin: ITEM_MARGIN,
    marginHorizontal: 6,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    marginBottom: 6,
  },
  docText: {
    fontSize: 10,
    color: "#6A6476",
  },
  duration: {
    position: "absolute",
    bottom: 3,
    right: 6,
    fontSize: 10,
    color: "#6A6476",
  },
  docTextContainer: {
    position: "absolute",
    bottom: 0,
  },
});
