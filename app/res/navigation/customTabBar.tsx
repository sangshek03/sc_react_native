import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { phoneWidth } from "../Helper";
import ChatListScreen from "../../src/screens/dashboard/ChatListScreen";
import { POPPINS_MEDIUM, POPPINS_REGULAR } from "../assets/fonts/fonts";
import NetworkManager from "../Network/NetworkManager";
import { Logger } from "../Helper";
import { ROOMLIST } from "../Network/URL";
import useStore from "../../src/zustand/store";
import Group from "../../src/screens/dashboard/Group";
import Feed from "../../src/screens/dashboard/Feed";
import { AppView } from "../components/commonComponents";

const CustomTabs = ({ navigation, selectedTabIndex, searchValue }: any) => {
  const [chatData, setChatData] = useState(null);
  const { setAllChat, setTabIndex, tabIndex } = useStore();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const { width } = useWindowDimensions();

  useEffect(() => {
    setSelectedIndex(tabIndex);
    //selectedIndex == 0 && _getContactList();
  }, [selectedIndex]);

  const tabs = [
    {
      key: "all-chat",
      title: "All Chat",
      component: ChatListScreen,
      navigation,
      selectedTabIndex,
      searchValue,
    },
    {
      key: "group",
      title: "Group",
      component: Group,
      navigation,
      selectedTabIndex,
      searchValue,
    },
    // { key: "feed", title: "Feed", component: Feed, navigation },
  ];
  const handleTabPress = (index: number) => {
    setSelectedIndex(index);
    setTabIndex(index);
    flatListRef.current?.scrollToIndex({ index, animated: true });
  };

  const renderTabBar = () => (
    <View style={styles.tabContainer}>
      {tabs.map((tab, index) => (
        <AppView key={tab.key}>
          <TouchableOpacity
            onPress={() => handleTabPress(index)}
            style={styles.tab}
          >
            <Text
              style={[
                styles.tabText,
                selectedIndex === index && styles.tabTextActive,
              ]}
            >
              {tab.title}
            </Text>
            {selectedIndex === index && <View style={styles.indicator} />}
          </TouchableOpacity>
          {index < tabs.length - 1 && <View style={styles.divider} />}
        </AppView>
      ))}
    </View>
  );

  const renderPage = ({ item }: { item: (typeof tabs)[number] }) => {
    const ScreenComponent = selectedIndex == 0 ? ChatListScreen : Group;
    return (
      <View style={{ width }}>
        <ScreenComponent
          navigation={item.navigation}
          chatData={chatData}
          selectedTabIndex={item.selectedTabIndex}
          searchValue={item.searchValue}
        />
      </View>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      {renderTabBar()}
      <FlatList
        ref={flatListRef}
        data={tabs}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        renderItem={renderPage}
        keyExtractor={(item) => item.key}
        onMomentumScrollEnd={(e) => {
          const newIndex = Math.round(e.nativeEvent.contentOffset.x / width);
          setSelectedIndex(newIndex);
          setTabIndex(newIndex);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  tabContainer: {
    marginTop: 10,
    flexDirection: "row",
    alignSelf: "center",
    backgroundColor: "white",
    width: phoneWidth - 30,
    borderRadius: 7,
    paddingHorizontal: 4,
    height: 40,
    //paddingVertical: 5,
    alignItems: "center",
    justifyContent: "space-between",

    borderWidth: 1,
    borderColor: "#E0E0E0",
  },
  tab: {
    flex: 1,
    //marginTop: ,
    //paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  tabText: {
    fontSize: 14,
    fontFamily: POPPINS_REGULAR,
    color: "#746789",
  },
  tabTextActive: {
    color: "#6C4AB6",
    fontSize: 14,
    fontFamily: POPPINS_MEDIUM,
  },
  indicator: {
    height: 2,
    backgroundColor: "#6C4AB6",
    width: "60%",
    marginTop: 6,
    position: "absolute",
    bottom: -9,
    borderRadius: 1,
  },
  divider: {
    width: 1,
    height: 15,
    backgroundColor: "#EAEAEA",
  },
  page: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default CustomTabs;
