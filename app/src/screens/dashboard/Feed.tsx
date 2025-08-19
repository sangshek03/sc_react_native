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

const Feed = () => {
  const { feedList, setFeedList } = useStore();

  useEffect(() => {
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
    fetchFeedList();
  }, []);

  const _renderItem = ({ item }: any) => {
    return (
      <AppView style={styles.itemContainer}>
        <AppFastImage
          source={{ uri: `${ASSET_URL}/${item.image}` }}
          style={{
            top: -10,
            width: phoneWidth - 42,
            height: phoneWidth * 0.4,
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
        contentContainerStyle={{ paddingVertical: 20 }}
        ItemSeparatorComponent={() => <AppView style={{ height: 10 }} />}
      />
    </AppView>
  );
};

export default Feed;

const styles = StyleSheet.create({
  itemContainer: {
    marginTop: 20,
    alignSelf: "center",
    width: phoneWidth - 40,

    borderWidth: 1,
    borderColor: "#E9E4F3",
    paddingVertical: 10,
    backgroundColor: "#fff",
    borderRadius: 10,
    marginHorizontal: 10,
    marginVertical: 5,
  },
});
