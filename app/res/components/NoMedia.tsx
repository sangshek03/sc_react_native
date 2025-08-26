import { StyleSheet, Text, View } from "react-native";
import React, { useContext } from "react";
import { AppText, AppView } from "./commonComponents";
import NoMediaIcon from "../assets/svg/nomedia.svg";
import { ThemeContext } from "../Theme/ThemeContext";
import { apptheme } from "../Theme/theme";
import { phoneWidth } from "../Helper";
const NoMedia = () => {
  const theme = useContext(ThemeContext);
  return (
    <AppView
      style={{
        alignItems: "center",
        justifyContent: "center",
        marginTop: phoneWidth / 5,
      }}
    >
      <NoMediaIcon />
      <AppText style={{ ...apptheme.h14_500, color: theme.primaryBlack }}>
        {"No Media yet!"}
      </AppText>
    </AppView>
  );
};

export default NoMedia;

const styles = StyleSheet.create({});
