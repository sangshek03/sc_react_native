import React from "react";
import {
  StyleSheet,
  Image,
  View,
  TouchableOpacity,
  Modal,
  Dimensions,
} from "react-native";
import { AppFastImage, AppText } from "./commonComponents";
import Cross from "../assets/svg/cross.svg";
import {
  SafeAreaProvider,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import Video from "react-native-video";
import { Logger } from "../Helper";
const { width, height } = Dimensions.get("window");

interface PreviewProps {
  visible: boolean;
  imageUri: string | null;
  type?: string;
  onClose: () => void;
  onSend: (uri: string) => void;
  isChatMessage?: boolean;
}

const Preview: React.FC<PreviewProps> = ({
  visible,
  imageUri,
  type,
  onClose,
  onSend,
  isChatMessage = false,
}) => {
  if (!imageUri) return null;
  Logger.log("imageUri", imageUri, type);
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

        {/* Image Preview */}
        {type?.split("/")[0] == "image" || type?.split("/")[0] == "images" ? (
          <View style={styles.imageWrapper}>
            <AppFastImage
              source={{ uri: imageUri }}
              style={styles.image}
              resizeMode="contain"
            />
          </View>
        ) : (
          <View style={styles.imageWrapper}>
            <Video
              source={{ uri: imageUri }}
              style={styles.image}
              resizeMode="contain"
              controls
            />
          </View>
        )}

        {/* Bottom send button */}
        {isChatMessage && (
          <View style={styles.bottomBar}>
            <TouchableOpacity
              style={styles.sendButton}
              onPress={() => onSend(imageUri)}
            >
              <AppText style={styles.sendText}>Send</AppText>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </Modal>
  );
};

export default Preview;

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
  },
  image: {
    width: width,
    height: height * 0.7,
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
