import React, { useState, useRef, useEffect } from "react";
import {
  StyleSheet,
  Image,
  View,
  TouchableOpacity,
  Modal,
  Dimensions,
} from "react-native";
import Cross from "../../../res/assets/svg/cross.svg";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import Video from "react-native-video";
import { Logger } from "../../../res/Helper";
import { AppList, AppText } from "../../../res/components/commonComponents";
const { width, height } = Dimensions.get("window");

interface PreviewProps {
  data: any[];
  visible: boolean;
  onClose: () => void;
  onSend: (dataWithDurations: any[]) => void;
}

const MultiMediaPreview: React.FC<PreviewProps> = ({
  data,
  visible,
  onClose,
  onSend,
}) => {
  // Early return BEFORE any hooks are called
  if (!data) return null;

  const [videoDurations, setVideoDurations] = useState<{
    [key: string]: number;
  }>({});

  const handleVideoLoad = (videoData: any, uri: string) => {
    Logger.log("Video loaded:", videoData.duration, "for uri:", uri);
    setVideoDurations((prev) => ({
      ...prev,
      [uri]: videoData.duration * 1000, // Convert seconds to milliseconds
    }));
  };

  const handleSend = () => {
    // Add duration information to video items
    const dataWithDurations = data.map((item) => {
      if (item.type?.split("/")[0] === "video") {
        return {
          ...item,
          duration: videoDurations[item.uri] || undefined,
        };
      }
      return item;
    });

    Logger.log("Sending data with durations:", dataWithDurations);
    onSend(dataWithDurations);
  };

  const renderItem = ({ item }: any) => {
    const { type, uri } = item;
    const isVideo = type?.split("/")[0] === "video";

    return (
      <View>
        {/* Image Preview */}
        {type?.split("/")[0] == "image" ? (
          <View style={styles.imageWrapper}>
            <Image
              source={{ uri: uri }}
              style={styles.image}
              resizeMode="contain"
            />
          </View>
        ) : (
          <View style={styles.imageWrapper}>
            <Video
              source={{ uri: uri }}
              style={styles.image}
              resizeMode="contain"
              controls
              paused
              onLoad={(data) => handleVideoLoad(data, uri)}
            />
            {/* Display duration if available */}
            {/* {isVideo && videoDurations[uri] && (
              <View style={styles.durationOverlay}>
                <AppText style={styles.durationText}>
                  {formatDuration(videoDurations[uri])}
                </AppText>
              </View>
            )} */}
          </View>
        )}
      </View>
    );
  };

  const formatDuration = (milliseconds: number): string => {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
      transparent={false}
    >
      <View style={styles.container}>
        {/* Top bar with close icon */}
        <TouchableOpacity
          style={[styles.topBar, { marginTop: useSafeAreaInsets().top + 20 }]}
          onPress={onClose}
        >
          <Cross />
        </TouchableOpacity>
        <AppList
          horizontal
          data={data}
          renderItem={renderItem}
          contentContainerStyle={{ alignItems: "center" }}
        />

        {/* Bottom send button */}
        {
          <View style={styles.bottomBar}>
            <TouchableOpacity style={styles.sendButton} onPress={handleSend}>
              <AppText style={styles.sendText}>Send</AppText>
            </TouchableOpacity>
          </View>
        }
      </View>
    </Modal>
  );
};

export default MultiMediaPreview;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  topBar: {
    padding: 16,
    flexDirection: "row",
    justifyContent: "flex-start",
  },
  imageWrapper: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  image: {
    width: width,
    height: height * 0.7,
  },
  durationOverlay: {
    position: "absolute",
    bottom: 20,
    right: 20,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  durationText: {
    color: "white",
    fontSize: 12,
    fontWeight: "600",
  },
  bottomBar: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#333",
    backgroundColor: "#111",
  },
  sendButton: {
    backgroundColor: "#6C4AB6",
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: "center",
  },
  sendText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
  },
});
