import { Dimensions, FlatList, StyleSheet, Text, View } from "react-native";
import React, { useContext } from "react";
import {
  AppList,
  AppSafeArea,
  AppView,
} from "../../../res/components/commonComponents";
import { TouchableOpacity } from "react-native";
import Chatback from "../../../res/assets/svg/chatback.svg";
import { ThemeContext } from "../../../res/Theme/ThemeContext";
import { apptheme } from "../../../res/Theme/theme";
import { AppText } from "../../../res/components/commonComponents";
import RenderMedia from "../../../res/components/RenderMedia";
import { phoneWidth } from "../../../res/Helper";

const ITEM_MARGIN = 8;
const NUM_COLUMNS = 3;
const ITEM_SIZE =
  (Dimensions.get("window").width - ITEM_MARGIN * (NUM_COLUMNS + 1)) /
  NUM_COLUMNS;
const AllChatMedia = ({ navigation, route }: any) => {
  const theme = useContext(ThemeContext);
  const { chatMediaList, name } = route?.params;

  const _renderMedia = ({ item, index }: any) => {
    return (
      <AppView
        style={{
          width: ITEM_SIZE,
          height: ITEM_SIZE,
        }}
      >
        <RenderMedia item={item} index={index} />
      </AppView>
    );
  };
  return (
    <AppSafeArea style={{ flex: 1, backgroundColor: theme.white }}>
      <TouchableOpacity
        activeOpacity={0.8}
        style={styles.backButton}
        onPress={() => {
          navigation.goBack();
        }}
      >
        <Chatback />
        <AppText
          style={{
            ...apptheme.h18,
            marginLeft: 20,

            color: theme.primaryBlack,
          }}
        >
          {name}
        </AppText>
      </TouchableOpacity>
      <AppView
        isRow
        style={{
          justifyContent: "space-between",
          marginHorizontal: 15,
          marginTop: phoneWidth * 0.08,
        }}
      >
        <AppText style={{ ...apptheme.h14_500, color: theme.primaryBlack }}>
          {"Media Links"}
        </AppText>

        <AppText
          style={{
            ...apptheme.h14_500,
            color: theme.color89,
          }}
        >
          {chatMediaList?.length}
        </AppText>
      </AppView>
      <FlatList
        data={chatMediaList}
        renderItem={_renderMedia}
        numColumns={3}
        columnWrapperStyle={{
          justifyContent: "space-between",
        }}
        contentContainerStyle={{
          marginHorizontal: 12,
          marginTop: 10,
        }}
      />
    </AppSafeArea>
  );
};

export default AllChatMedia;

const styles = StyleSheet.create({
  backButton: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: 15,
    marginTop: 15,
  },
  list: {
    flex: 1,
    marginTop: 20,
    paddingHorizontal: 16,

    borderRadius: 6,
  },
});
