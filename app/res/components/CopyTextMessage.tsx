import React from "react";
import { View, Text, StyleSheet, TouchableOpacity, Alert } from "react-native";
import Clipboard from "@react-native-clipboard/clipboard";


const CopyTextMessage = ({ message }: { message: string }) => {
  const copyToClipboard = async () => {
    await Clipboard.setString(message);
    Alert.alert("Copied!", "Message copied to clipboard.");
  };

  return (
    <TouchableOpacity onLongPress={copyToClipboard}>
      <View style={styles.messageContainer}>
        <Text style={styles.messageText}>{message}</Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  messageContainer: {
    padding: 10,
    margin: 5,
    backgroundColor: "#CFC1E8",
    borderRadius: 8,
  },
  messageText: {
    fontSize: 16,
    color: "#000",
  },
});

export default CopyTextMessage;
