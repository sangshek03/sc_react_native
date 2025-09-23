import { StyleSheet, TouchableOpacity } from "react-native";
import React from "react";
import { AppText, AppView } from "./commonComponents";
import Chatback from "../assets/svg/chatback.svg";
import DeleteIcon from "../assets/svg/removeicon.svg";
import CopyIcon from "../assets/svg/copyicon.svg";
import ForwordIcon from "../assets/svg/forwordicon.svg";

interface ChatSelectionProps {
  isCopyVisible: boolean;
  isForwardVisible: boolean;
  onPressforwordChat?: () => void;
  onPressCopyChat?: () => void;
  onPressDeleteChat?: () => void;
  onPressBack: () => void;
}

export const ChatSelectionHeader: React.FC<ChatSelectionProps> = ({
  isCopyVisible,
  isForwardVisible,
  onPressCopyChat,
  onPressforwordChat,
  onPressDeleteChat,
  onPressBack,
}) => {
  return (
    <AppView isRow style={styles.container}>
      {/* Back Button */}
      <TouchableOpacity style={styles.backButton} onPress={onPressBack}>
        <Chatback />
      </TouchableOpacity>

      <AppView
        isRow
        style={{ flex: 2, justifyContent: "flex-end", right: -20 }}
      >
        {/* Delete chat Button */}
        <TouchableOpacity style={styles.backButton} onPress={onPressDeleteChat}>
          <AppView style={{ right: 10, height: 40, width: 40 }}>
            <DeleteIcon />
          </AppView>
        </TouchableOpacity>

        {/* Copy Chat Button */}
        {isCopyVisible ? (
          <TouchableOpacity style={styles.backButton} onPress={onPressCopyChat}>
            <AppView style={{ right: 10, height: 40, width: 40 }}>
              <CopyIcon />
            </AppView>
          </TouchableOpacity>
        ) : null}

        {/* Forword Button */}
        {isForwardVisible ? (
          <TouchableOpacity
            style={styles.backButton}
            onPress={onPressforwordChat}
          >
            <AppText style={{ right: 10, height: 40, width: 40 }}>
              <ForwordIcon />
            </AppText>
          </TouchableOpacity>
        ) : null}
      </AppView>
    </AppView>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    padding: 10,
    backgroundColor: "white",
  },
  backButton: {
    marginRight: 10,
  },
  backButtonText: {
    fontSize: 24,
    fontWeight: "bold",
  },
  content: {
    flex: 1,
    alignItems: "center",
  },
  profileImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 10,
  },
  nameContainer: {
    flex: 1,
  },
  name: {
    fontSize: 16,
    fontWeight: "bold",
  },
  status: {
    fontSize: 12,
    color: "#666",
  },
  circle: {
    width: 46,
    height: 46,
    borderRadius: 100,
    marginRight: 10,
    backgroundColor: "#FFE9DE",
    alignItems: "center",
    justifyContent: "center",
  },
});
