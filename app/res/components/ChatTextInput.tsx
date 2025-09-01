import { Platform, StyleSheet, Text, View } from "react-native";
import React, { useContext, useState } from "react";
import { AppView, ImagePickerBottomSheet } from "./commonComponents";
import { isAndroid, Logger, phoneWidth } from "../Helper";
import { TextInput } from "react-native";
import { TouchableOpacity } from "react-native";
import Paperclip from "../assets/svg/paperclip.svg";
import Camera from "../assets/svg/chatcamera.svg";
import Send from "../assets/svg/send.svg";
import { ThemeContext } from "../Theme/ThemeContext";
import ImageCropPicker from "react-native-image-crop-picker";

const ChatTextInput = (props: any) => {
  const {
    sendMessage,
    handleImagePickedVideo,
    handleImagePicked,
    handleDocumentPicked,
    onFocus,
    activeOpacity,
  } = props;
  const [inputText, setInputText] = useState("");
  const [showAttachmentPicker, setShowAttachmentPicker] = useState(false);
  const theme = useContext(ThemeContext);

  const sendMe = () => {
    sendMessage(inputText);
    setInputText("");
  };

  const handleCamera = async () => {
    try {
      const result = await ImageCropPicker.openCamera({
        mediaType: "photo",
      });
      if (result) {
        Logger.log("result", result);
        handleImagePicked?.(result);
      }
    } catch (error) {
      // Handle cancellation or error
    }
    setShowAttachmentPicker(false);
  };
  const bottomMargin = isAndroid ? (Platform.Version >= "35" ? 30 : 0) : 30;
  return (
    <AppView
      isRow
      style={{
        alignItems: "center",
        //alignSelf: "center",

        marginBottom: bottomMargin,
        justifyContent: "space-evenly",
      }}
    >
      <AppView isRow style={styles.inputContainer}>
        <TextInput
          cursorColor={theme.themeColor}
          placeholderTextColor={theme.color89}
          style={styles.input}
          placeholder="Type something"
          value={inputText}
          onFocus={onFocus}
          onChangeText={setInputText}
          onSubmitEditing={sendMe}
          multiline
          numberOfLines={4}
        />
        <TouchableOpacity
          style={{ marginRight: 15 }}
          onPress={() => setShowAttachmentPicker(true)}
        >
          <Paperclip />
        </TouchableOpacity>
        <TouchableOpacity
          style={{ marginRight: 15 }}
          onPress={() => handleCamera()}
        >
          <Camera />
        </TouchableOpacity>
      </AppView>

      <TouchableOpacity
        disabled={inputText == "" ? true : false}
        style={[styles.sendButton, { backgroundColor: theme.themeColor }]}
        onPress={sendMe}
      >
        <Send />
      </TouchableOpacity>
      <ImagePickerBottomSheet
        type="chat"
        isDocument
        onImagePicked={handleImagePicked}
        visible={showAttachmentPicker}
        onClose={() => setShowAttachmentPicker(false)}
        onImagePickedVideo={handleImagePickedVideo}
        onDocumentPicked={handleDocumentPicked}
      />
    </AppView>
  );
};

export default ChatTextInput;

const styles = StyleSheet.create({
  inputContainer: {
    width: phoneWidth - 85,
    height: 44,
    alignItems: "center",
    backgroundColor: "#FFFF",
    borderWidth: 1,
    borderColor: "#E2DFED",
    borderRadius: 8,
  },
  input: {
    flex: 1,
    padding: 10,
    marginRight: 10,
    maxHeight: 100,
    color: "#000",
  },
  attachmentButton: {
    marginRight: 10,
  },
  sendButton: {
    padding: 7,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
});
