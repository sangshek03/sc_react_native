import { StyleSheet, Text, View } from "react-native";
import React from "react";
import { BottomModal, BottomModalMethods } from "./BottomSheet";
import { TouchableOpacity } from "react-native";
import { AppText } from "./commonComponents";
import { ThemeContext } from "../Theme/ThemeContext";
import { useContext } from "react";
import { useRef } from "react";
import { phoneWidth } from "../Helper";
import { apptheme } from "../Theme/theme";

const ConfirmBottomSheet = (props: any) => {
  const { onYes, onNo, ref, title, height } = props;
  const bottomSheetRef = useRef<BottomModalMethods>(null);
  const theme = useContext(ThemeContext);
  return (
    <BottomModal ref={ref} height={height || 200}>
      {title && (
        <AppText
          style={{
            marginLeft: 20,
            paddingBottom: 20,
            ...apptheme.h16_500,
            color: theme.black,
          }}
        >
          {title}
        </AppText>
      )}
      <TouchableOpacity
        style={{ ...styles.yesContainer, backgroundColor: theme.themeColor }}
        onPress={() => {
          onYes();
          ref.current?.close();
        }}
      >
        <AppText style={{ color: theme.white }}>{"Yes"}</AppText>
      </TouchableOpacity>
      <TouchableOpacity
        style={{ ...styles.noContainer, borderColor: theme.themeColor }}
        onPress={() => {
          onNo();
          ref.current?.close();
        }}
      >
        <AppText style={{ color: theme.themeColor }}>{"No"}</AppText>
      </TouchableOpacity>
    </BottomModal>
  );
};

export default ConfirmBottomSheet;

const styles = StyleSheet.create({
  yesContainer: {
    alignSelf: "center",
    width: phoneWidth - 40,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 5,
  },
  noContainer: {
    marginTop: 20,
    alignSelf: "center",
    width: phoneWidth - 40,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 5,
    borderWidth: 1,
  },
});
