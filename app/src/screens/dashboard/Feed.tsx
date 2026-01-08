import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import React, { useEffect } from "react";
import {
  AppFastImage,
  AppList,
  AppText,
  AppView,
} from "../../../res/components/commonComponents";
import useStore from "../../../src/zustand/store";
import NetworkManager from "../../../res/Network/NetworkManager";
import { ASSET_URL, FEED_LIST } from "../../../res/Network/URL";
import { Logger, phoneWidth } from "../../../res/Helper";
import { useFocusEffect } from "@react-navigation/native";
import { RouteNames } from "../../../res/navigation/routenames";
import { navigateToScreen } from "../../../res/navigation/rootNavigation";
import { useImagePreview } from "../../../res/HOC/withImagePreview";
import { apptheme } from "../../../res/Theme/theme";

const Feed = ({ navigation }: any) => {
  const { feedList, setFeedList } = useStore();
  const { showImagePreview } = useImagePreview();

  useFocusEffect(
    React.useCallback(() => {
      fetchFeedList();
    }, [])
  );

  const fetchFeedList = async () => {
    try {
      const response = await NetworkManager.networkManagerInstance?.get(
        FEED_LIST,
        undefined,
        false
      );
      Logger.log("feed list response", response);
      if (response != undefined) {
        setFeedList(response?.data?.list);
      }
    } catch (error) {
      console.error("Error fetching feed list:", error);
    }
  };

  const _renderItem = ({ item, index }: any) => {
    return (
      <TouchableOpacity
        onPress={() => navigateToScreen(RouteNames.feedChat, { feed: item })}
        style={{
          marginHorizontal: 15,
          flexDirection: "row",
          alignItems: "center",
          marginTop: index == 0 ? 0 : 10,
        }}
      >
        <TouchableOpacity
          onPress={() => showImagePreview(`${ASSET_URL}/${item.image}`)}
        >
          <AppFastImage
            source={{ uri: `${ASSET_URL}/${item.image}` }}
            style={{
              width: 46,
              height: 46,
              borderRadius: 100,
            }}
          />
        </TouchableOpacity>
        <AppView style={{ flex: 1 }}>
          <AppText
            style={{
              ...apptheme.h15,
              marginLeft: 15,
            }}
          >
            {item.name}
          </AppText>
          <AppText
            numberOfLines={1}
            style={{
              ...apptheme.h14,
              marginLeft: 15,
              maxWidth: phoneWidth - 150,
              color: "#555",
            }}
          >
            {item.uniqueId == "ASTRO_AdFEMDYCUQPS0"
              ? item.messageList[item.messageList.length - 1].message
              : item?.lastMessage?.title}
          </AppText>
        </AppView>
        <AppText
          style={{
            ...apptheme.h12_400,

            color: "#888",
          }}
        >
          {new Date(
            item.messageList[item.messageList.length - 1].timestamp
          ).toLocaleString(undefined, {
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
          })}
        </AppText>
      </TouchableOpacity>
    );
  };

  return (
    <AppView>
      <AppList
        data={feedList}
        renderItem={_renderItem}
        contentContainerStyle={{ marginVertical: 10 }}
        ItemSeparatorComponent={() => (
          <AppView
            style={{
              width: phoneWidth - 40,
              alignSelf: "center",
              marginTop: 10,
              backgroundColor: "#E8E6F1",
              height: 1,
            }}
          />
        )}
      />
    </AppView>
  );
};

export default Feed;

const styles = StyleSheet.create({
  itemContainer: {
    alignItems: "center",
  },
});
