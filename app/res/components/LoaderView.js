import React, { Component } from "react";
import { View, StyleSheet, ActivityIndicator } from "react-native";

export default class LoderView extends Component {
  render() {
    if (this.props.animate)
      return (
        <View style={styles.container}>
          <ActivityIndicator size="large" color="#6C4AB6" />
        </View>
      );
    else return null;
  }
}

const styles = StyleSheet.create({
  container: {
    position: "absolute",
    left: 0,
    top: 0,
    bottom: 0,
    right: 0,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  loader: {
    width: "20%",
  },
});
