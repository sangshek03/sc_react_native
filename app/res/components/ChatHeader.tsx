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
import useStore from "../../src/zustand/store";
import FastImage from "react-native-fast-image";
import People from "../assets/svg/people.svg";
interface ChatHeaderProps {
  name: any;
  profileImage?: string;
  onPressBack?: () => void;
  onlineStatus?: string;
  isGroup?: boolean;
  navigation?: any;
  groupId?: string;
  roomDetails?: any;
  creaded_by?: string;
  isFeedChat?: boolean;
  isTyping?: boolean;
  onPressBlock?: () => void;
}

const ChatHeader = ({
  name,
  profileImage,
  onPressBack,
  onlineStatus,
  isGroup,
  navigation,
  groupId,
  roomDetails,
  creaded_by,
  isFeedChat = false,
  onPressBlock,
  isTyping = false,
}: ChatHeaderProps) => {
  const theme = useContext(ThemeContext);
  const { user, isBlocked } = useStore();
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
            source={{
              uri: profileImage?.startsWith("/")
                ? `${ASSET_URL}${profileImage}`
                : `${ASSET_URL}/${profileImage}`,
              cache: FastImage.cacheControl.web,
            }}
            style={styles.profileImage}
            resizeMode="cover"
          />
        ) : (
          <AppView style={styles.circle}>
            {isGroup ? <People width={30} height={30} /> : <ContactIcon />}
          </AppView>
        )}
        <TouchableOpacity
          disabled={isFeedChat}
          style={styles.nameContainer}
          onPress={() => {
            if (isGroup) {
              navigation.navigate(RouteNames.groupDetails, {
                roomDetails,
                groupId,
              });
            } else {
              navigation.navigate(RouteNames.userchatdetails, {
                roomDetails,
                groupId,
              });
            }
          }}
        >
          <AppText
            numberOfLines={1}
            style={{ ...apptheme.h15, color: theme.primaryBlack }}
          >
            {name}
          </AppText>
          {isGroup ? (
            <AppText
              style={{
                ...apptheme.h12_400,
                color: theme.color9B,
              }}
            >
              {"tap here for group info"}
            </AppText>
          ) : isFeedChat ? null : (
            <AppText
              style={{
                ...apptheme.h12_600,
                color: onlineStatus ? theme.color8A : "red",
              }}
            >
              {isTyping ? "Typing..." : onlineStatus ? "Online" : "Offline"}
            </AppText>
          )}
        </TouchableOpacity>
      </AppView>
      {isGroup
        ? user?._id == creaded_by && (
            <Tooltip
              isVisible={toolTipVisible}
              contentStyle={{ borderRadius: 5 }}
              content={
                <TouchableOpacity
                  style={{}}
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
          )
        : null}
      {isGroup || isFeedChat ? null : (
        <Tooltip
          isVisible={toolTipVisible}
          contentStyle={{ borderRadius: 5 }}
          content={
            <TouchableOpacity
              onPress={() => {
                setToolTipVisible(false);
                onPressBlock!();
              }}
            >
              <AppText>{isBlocked ? "Unblock" : "Block"}</AppText>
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
