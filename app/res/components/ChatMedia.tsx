import {
  StyleSheet,
  Text,
  View,
  FlatList,
  Image,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import React, { useContext, useEffect, useState } from "react";
import { AppFastImage, AppList, AppText, AppView } from "./commonComponents";
import Gallery from "../assets/svg/gallery.svg";
import Document from "../assets/svg/document.svg";
import Video from "../assets/svg/video.svg";
import { ThemeContext } from "../Theme/ThemeContext";
import { apptheme } from "../Theme/theme";
import ArrowRight from "../assets/svg/arrow-right.svg";
import NetworkManager from "../Network/NetworkManager";
import { ASSET_URL, MEDIA_LIST } from "../Network/URL";
import { isAndroid, Logger } from "../Helper";
import useStore from "../../src/zustand/store";
import NoMedia from "./NoMedia";
import { decrypt } from "../../src/utils/Utility";
import Grid from "./Grid";
import RenderMedia from "./RenderMedia";
import { RouteNames } from "../navigation/routenames";
import { navigateToScreen } from "../navigation/rootNavigation";
import { useRealm } from "@realm/react";
import { getDownloadedMediaMessages } from "../../src/realm/chatRoomUtils";
const mediaData = [
  { id: "1", type: "image" },
  { id: "2", type: "image" },
  { id: "3", type: "image" },
  {
    id: "4",
    type: "document",
    name: "BA20250...",
    size: "132 kB",
    ext: ".PDF",
  },
  {
    id: "5",
    type: "document",
    name: "BA20250...",
    size: "132 kB",
    ext: ".PDF",
  },
  {
    id: "6",
    type: "document",
    name: "BA20250...",
    size: "132 kB",
    ext: ".PDF",
  },
  { id: "7", type: "image" },
  { id: "8", type: "image" },
  { id: "9", type: "image" },
  { id: "10", type: "video", duration: "2:29" },
  { id: "11", type: "image" },
  { id: "12", type: "image" },
];

const ChatMedia = (props: any) => {
  const { roomId, isGroup, name } = props;

  const theme = useContext(ThemeContext);
  const { chatMediaList, setChatMediaList, chatKey } = useStore();
  const realm = useRealm();
  const [realmMediaList, setRealmMediaList] = useState<any[]>([]);

  // Load media messages from Realm database
  useEffect(() => {
    if (roomId && realm) {
      try {
        const mediaMessages = getDownloadedMediaMessages(realm, roomId);
        setRealmMediaList(mediaMessages);
        Logger.log(
          `Loaded ${mediaMessages.length} downloaded media messages from Realm for room ${roomId}`
        );
      } catch (error) {
        Logger.log("Error loading media from Realm:", error);
        setRealmMediaList([]);
      }
    }
  }, [roomId, realm]);

  // Use Realm data if available, otherwise fall back to API data
  const displayMediaList =
    realmMediaList.length > 0 ? realmMediaList : chatMediaList;

  return (
    <AppView style={styles.container}>
      <TouchableOpacity
        disabled={displayMediaList?.length > 12 ? false : true}
        onPress={() => {
          navigateToScreen(RouteNames.allChatMedia, {
            chatMediaList: displayMediaList,
            isGroup: isGroup,
            name: name,
          });
        }}
        activeOpacity={1}
        style={styles.header}
      >
        <AppText style={{ ...apptheme.h14_500, color: theme.primaryBlack }}>
          {"Media Links"}
        </AppText>
        <AppView isRow>
          <AppText
            style={{
              ...apptheme.h14_500,
              color: theme.color89,
              paddingRight: displayMediaList.length > 12 ? 10 : 0,
            }}
          >
            {displayMediaList.length > 0 ? displayMediaList.length : ""}
          </AppText>
          {displayMediaList.length > 12 && (
            <ArrowRight width={20} height={20} />
          )}
        </AppView>
      </TouchableOpacity>
      {isGroup ? (
        <AppView isRow style={{}}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{
              marginHorizontal: 10,
              marginTop: 5,
              paddingRight: isAndroid ? 20 : 10,
            }}
            style={{}}
          >
            {displayMediaList.slice(0, 12)?.map((item: any, index: number) => {
              return <RenderMedia item={item} index={index} />;
            })}
          </ScrollView>
        </AppView>
      ) : displayMediaList.length > 0 ? (
        <Grid data={displayMediaList} />
      ) : (
        <NoMedia />
      )}
    </AppView>
  );
};

export default ChatMedia;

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
    // aspectRatio: 1, // makes it square
    margin: 2,
    borderRadius: 6,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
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
    bottom: 6,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  item: {
    flex: 1,
    marginHorizontal: 0,
  },
  placeholder: {
    flex: 1,
  },
});
