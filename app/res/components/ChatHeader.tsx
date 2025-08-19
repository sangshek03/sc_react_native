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
import Tooltip from "react-native-tooltip-2";
import { RouteNames } from "../navigation/routenames";
import { Placement } from "react-native-tooltip-2";
import { useNavigation } from "@react-navigation/native";
import { Pressable } from "react-native";
interface ChatHeaderProps {
  name: string;
  profileImage?: string;
  onPressBack?: () => void;
  onlineStatus?: string;
  isGroup?: boolean;
  navigation?: any;
  groupId?: string;
}

const ChatHeader = ({
  name,
  profileImage,
  onPressBack,
  onlineStatus,
  isGroup,
  navigation,
  groupId,
}: ChatHeaderProps) => {
  const theme = useContext(ThemeContext);

  const [toolTipVisible, setToolTipVisible] = React.useState(false);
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
          {isGroup ? (
            <AppText
              style={{
                ...apptheme.h12_400,
                color: theme.color8A,
              }}
            >
              {"tap here for group info"}
            </AppText>
          ) : (
            <AppText
              style={{
                ...apptheme.h12_400,
                color: onlineStatus ? theme.color8A : "red",
              }}
            >
              {onlineStatus ? "Active Now" : "Offline"}
            </AppText>
          )}
        </AppView>
      </AppView>
      {isGroup && (
        <Tooltip
          isVisible={toolTipVisible}
          contentStyle={{ borderRadius: 5 }}
          content={
            <TouchableOpacity
              onPress={() => {
                navigation.navigate(RouteNames.createGroup, {
                  fromGroup: true,
                  groupId,
                });
                setToolTipVisible(false);
              }}
            >
              <AppText>{"Add Member"}</AppText>
            </TouchableOpacity>
          }
          placement={Placement.BOTTOM}
          onClose={() => setToolTipVisible(false)}
        >
          <Pressable
            style={{}}
            onPress={() => {
              setToolTipVisible(true);
            }}
          >
            <ThreeDot style={{ marginLeft: 10 }} />
          </Pressable>
        </Tooltip>
      )}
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
