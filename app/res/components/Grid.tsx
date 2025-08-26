import { StyleSheet, Text, View } from "react-native";
import React from "react";
import RenderMedia from "./RenderMedia";
import { Logger } from "../Helper";

const Grid = ({ data }: any) => {
  Logger.log("data", data);
  // Split into chunks of 3
  const rows = [];
  for (let i = 0; i < data.length; i += 3) {
    rows.push(data.slice(i, i + 3));
  }

  return (
    <View style={styles.mediaContainer}>
      {rows.map((row, rowIndex) => {
        while (row.length < 3) {
          row.push(null);
        }

        return (
          <View key={rowIndex} style={styles.row}>
            {row.map((item: any, index: any) => (
              <View key={index} style={styles.item}>
                {item ? (
                  <RenderMedia item={item} />
                ) : (
                  <View style={styles.placeholder} />
                )}
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
};

export default Grid;

const styles = StyleSheet.create({
  mediaContainer: {
    flex: 1,
    padding: 8,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  item: {
    flex: 1,
    marginHorizontal: 0,
  },
  placeholder: {
    flex: 1,
  },
});
