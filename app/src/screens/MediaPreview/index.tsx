import React from "react";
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
  onSend: () => void;
}

const MultiMediaPreview: React.FC<PreviewProps> = ({
  data,
  visible,
  onClose,
  onSend,
}) => {
  if (!data) return null;

  const renderItem = ({ item }: any) => {
    const { type, uri } = item;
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
            />
          </View>
        )}
      </View>
    );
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
            <TouchableOpacity style={styles.sendButton} onPress={onSend}>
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
