import React, { useContext } from "react";
import { StyleSheet, Image, TouchableOpacity, View } from "react-native";
import { AppFastImage, AppText, AppView } from "./commonComponents";
import { defaultProfileImage } from "../assets/Assets";
import Chatback from "../assets/svg/chatback.svg";
import ThreeDot from "../assets/svg/threedot.svg";
import { apptheme } from "../Theme/theme";
import { ThemeContext } from "../Theme/ThemeContext";
import { ASSET_URL } from "../Network/URL";
import ContactIcon from "../assets/svg/contactpic.svg";
interface ChatHeaderProps {
  name: string;
  profileImage?: string;
  onPressBack?: () => void;
  onlineStatus?: string;
}

const ChatHeader = ({
  name,
  profileImage,
  onPressBack,
  onlineStatus,
}: ChatHeaderProps) => {
  const theme = useContext(ThemeContext);
  return (
    <AppView isRow style={styles.container}>
      {onPressBack && (
        <TouchableOpacity style={styles.backButton} onPress={onPressBack}>
          <Chatback />
        </TouchableOpacity>
      )}
      <AppView isRow style={styles.content}>
        {profileImage ? (
          <AppFastImage
            source={{ uri: `${ASSET_URL}/${profileImage}` }}
            style={styles.profileImage}
            resizeMode="cover"
          />
        ) : (
          <AppView style={styles.circle}>
            <ContactIcon />
          </AppView>
        )}
        <AppView style={styles.nameContainer}>
          <AppText style={{ ...apptheme.h15, color: theme.primaryBlack }}>
            {name}
          </AppText>
          <AppText style={{ ...apptheme.h12_400, color: theme.color8A }}>
            {onlineStatus ? "Active Now" : ""}
          </AppText>
        </AppView>
      </AppView>
      <ThreeDot />
    </AppView>
  );
};

export default ChatHeader;

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    padding: 15,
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
