import React from "react";
import {
  StyleSheet,
  Image,
  View,
  TouchableOpacity,
  Modal,
  Dimensions,
} from "react-native";
import { AppText } from "./commonComponents";
import Cross from "../assets/svg/cross.svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";
const { width, height } = Dimensions.get("window");

interface PreviewProps {
  visible: boolean;
  imageUri: string | null;
  onClose: () => void;
  onSend: (uri: string) => void;
  isChatMessage?: boolean;
}

const Preview: React.FC<PreviewProps> = ({
  visible,
  imageUri,
  onClose,
  onSend,
  isChatMessage = true,
}) => {
  if (!imageUri) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent={false}>
      <View style={styles.container}>
        {/* Top bar with close icon */}
        <TouchableOpacity
          style={[styles.topBar, { marginTop: useSafeAreaInsets().top + 20 }]}
          onPress={onClose}
        >
          <Cross />
        </TouchableOpacity>

        {/* Image Preview */}
        <View style={styles.imageWrapper}>
          <Image
            source={{ uri: imageUri }}
            style={styles.image}
            resizeMode="contain"
          />
        </View>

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
