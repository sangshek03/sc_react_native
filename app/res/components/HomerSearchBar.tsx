import {
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import React, { useEffect } from "react";
import { AppView } from "./commonComponents";
import { searchbarBG } from "../assets/Assets";
import { phoneWidth } from "../Helper";
import { apptheme } from "../Theme/theme";
import { isAndroid } from "../Helper";
import { TextInput, Keyboard } from "react-native";
import { ThemeContext } from "../Theme/ThemeContext";
import { useContext } from "react";
import Search from "../assets/svg/search.svg";
import useStore from "../../src/zustand/store";

const HomerSearchBar = (props: any) => {
  const { onChangeText, value, onPressSearch } = props;
  const theme = useContext(ThemeContext);
  const searchInputRef = React.useRef<TextInput>(null);
  const { searchValue } = useStore();
  useEffect(() => {
    if (searchValue == "") {
      searchInputRef?.current?.clear();
    }
  }, [searchValue]);

  return (
    <AppView style={{ alignSelf: "center", marginTop: 10 }}>
      <ImageBackground
        source={searchbarBG}
        style={{
          width: phoneWidth - 30,
          height: 42,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <TextInput
          ref={searchInputRef}
          cursorColor={theme.themeColor}
          placeholderTextColor={theme.color89}
          placeholder="Search here"
          style={{
            ...apptheme.h16_400,
            color: theme.color89,
            marginLeft: 12,
            flex: 0.9,
            height: 70,
            //marginTop: isAndroid ? 5 : 0,
          }}
          allowFontScaling={false}
          onChangeText={onChangeText}
          value={value}
        />
        <TouchableOpacity
          onPress={() => {
            searchInputRef.current?.focus();
            if (onPressSearch) onPressSearch();
          }}
        >
          <Search style={{ marginRight: 12 }} />
        </TouchableOpacity>
      </ImageBackground>
    </AppView>
  );
};

export default HomerSearchBar;

const styles = StyleSheet.create({});
