import { StyleSheet, Text, View } from "react-native";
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

const Feed = () => {
  const { feedList, setFeedList } = useStore();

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
      <AppView
        isRow
        style={{
          marginHorizontal: 15,
          alignItems: "center",
          marginTop: index == 0 ? 0 : 10,
        }}
      >
        <AppFastImage
          source={{ uri: `${ASSET_URL}/${item.image}` }}
          style={{
            width: 46,
            height: 46,
            borderRadius: 100,
          }}
        />
        <AppText style={{ marginLeft: 10 }}>{item.name}</AppText>
      </AppView>
    );
  };

  return (
    <AppView>
      <AppList
        data={feedList}
        renderItem={_renderItem}
        contentContainerStyle={{ marginVertical: 20 }}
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
