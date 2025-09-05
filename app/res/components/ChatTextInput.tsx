import { Keyboard, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from "react-native";
import React, { useContext, useEffect, useRef, useState } from "react";
import { AppView, ImagePickerBottomSheet } from "./commonComponents";
import { formatTime, isAndroid, Logger, phoneWidth } from "../Helper";
import { TextInput } from "react-native";
import { TouchableOpacity } from "react-native";
import Paperclip from "../assets/svg/paperclip.svg";
import Camera from "../assets/svg/chatcamera.svg";
import Send from "../assets/svg/send.svg";
import Record from "../assets/svg/record.svg";
import { ThemeContext } from "../Theme/ThemeContext";
import ImageCropPicker from "react-native-image-crop-picker";
import { BottomModalMethods } from "./BottomSheet";
import MediaBottomSheet from "./MediaBottomSheet";
import Utility from "../../src/utils/Utility";
import { requestAudioPermission } from "../../src/utils/permissionHandler";
import { startRecording, stopRecording } from "../../src/utils/audioUtils";

const ChatTextInput = (props: any) => {
  const {
    sendMessage,
    handleImagePickedVideo,
    handleImagePicked,
    handleDocumentPicked,
    onFocus,
    onStopRecording,
    activeOpacity,
  } = props;
  const [inputText, setInputText] = useState("");
  const [showAttachmentPicker, setShowAttachmentPicker] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const theme = useContext(ThemeContext);
  const [isRecording, setIsRecording] = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const [audioPath, setAudioPath] = useState("");
  const sheetRef = useRef<BottomModalMethods>(null);
  const [inputHeight, setInputHeight] = useState(44);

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
    } catch (error) {}
    setShowAttachmentPicker(false);
  };

  const _startRecording = async () => {
    setIsRecording(true);
    const path = await startRecording((pos: any) => {
      setRecordTime(pos); // update state every tick
    });
    setAudioPath(path!);
  };

  const _stopRecording = async () => {
    if (isRecording) {
      const res = await stopRecording();
      Logger.log("resssss", res);
      setIsRecording(false);
      setRecordTime(0);
      onStopRecording?.(audioPath);
    }
  };

  const bottomMargin = isAndroid ? (Platform.Version >= "35" ? 30 : 0) : 30;

    //keyboard state detection and attachment picker management
    useEffect(() => {
      const keyboardDidShowListener = Keyboard.addListener("keyboardDidShow", () => {
        setIsKeyboardOpen(true);
        // Don't auto-hide attachment picker when keyboard opens
      });

      const keyboardDidHideListener = Keyboard.addListener("keyboardDidHide", () => {
        setIsKeyboardOpen(false);
      });

      return () => {
        keyboardDidShowListener.remove();
        keyboardDidHideListener.remove();
      };
    }, []);

  return (
    <>
    <AppView
      isRow
      style={{
        // alignItems: "center",
        //alignSelf: "center",

        marginBottom: bottomMargin,
        justifyContent: "space-evenly",
      }}
    >
      <AppView isRow style={styles.inputContainer}>
        <TextInput
          caretHidden={isRecording}
          cursorColor={theme.themeColor}
          placeholderTextColor={theme.color89}
          style={[styles.input,{flex:0.75, height: Math.min(inputHeight, 140) }]}
          style={styles.input}
          placeholder={
            isRecording
              ? `Recording ${formatTime(recordTime)}`
              : "Type something"
          }
          value={inputText}
          onFocus={onFocus}
          onChangeText={setInputText}
          onSubmitEditing={sendMe}
          multiline
          numberOfLines={5}
          onContentSizeChange={(event) =>
            setInputHeight(event.nativeEvent.contentSize.height)
          }

        />
        <TouchableOpacity
          style={{ marginRight: 15,bottom:8,position:'absolute',right:40}}
           onPress={()=>{
              setShowAttachmentPicker(!showAttachmentPicker);
          }}
        >
          <Paperclip />
        </TouchableOpacity>
        <TouchableOpacity
          style={{ marginRight: 15,bottom:8,position:'absolute',right:0}}
          onPress={() => handleCamera()}
        >
          <Camera />
        </TouchableOpacity>
      </AppView>
      {inputText == "" ? (
        <TouchableOpacity
          style={[styles.recordButton, { backgroundColor: theme.themeColor }]}
          onPressIn={() => {
            if (isAndroid) {
              requestAudioPermission();
            }
            Utility.sharedInstance.showToast("Hold to record, release to send");
          }}
          delayLongPress={500}
          onLongPress={_startRecording}
          onPressOut={_stopRecording}
        >
          <Record width={26} height={26} />
        </TouchableOpacity>
      ) : (
        <TouchableOpacity
               disabled={inputText == "" ? true : false}
               style={[styles.sendButton, { backgroundColor: theme.themeColor,bottom:2,position:'absolute',right: 10}]}
               onPress={sendMe}
             >
               <Send />
             </TouchableOpacity>
      )}
      <ImagePickerBottomSheet
        type="chat"
        isDocument
        onImagePicked={handleImagePicked}
        visible={showAttachmentPicker}
        onClose={() => setShowAttachmentPicker(false)}
        onImagePickedVideo={handleImagePickedVideo}
        onDocumentPicked={handleDocumentPicked}
      /> */}
    </AppView>

    {/* Render MediaBottomSheet outside the main container for better positioning */}

    {!showAttachmentPicker ? null : (
        <KeyboardAvoidingView>
      <MediaBottomSheet
        type="chat"
        isDocument
        visible={showAttachmentPicker}
        onClose={()=>{setShowAttachmentPicker(false)}}
        isKeyboardOpen={isKeyboardOpen}
        onImagePickedVideo={handleImagePickedVideo}
        onDocumentPicked={handleDocumentPicked}
        onImagePicked={handleImagePicked}
        bottomHeight= {60}//{Math.min(inputHeight, 144)}
      />
      </KeyboardAvoidingView>

    )}

    </>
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
  recordButton: {
    padding: 7,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
});
