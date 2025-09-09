import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
  Animated,
  Dimensions,
} from "react-native";
import React, { useContext, useEffect, useRef, useState } from "react";
import { AppIcon, AppView, ImagePickerBottomSheet } from "./commonComponents";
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
import { Vibration } from "react-native";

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

  // Swipe-to-cancel states
  const [isSwipeToCancel, setIsSwipeToCancel] = useState(false);
  const [shouldCancelRecording, setShouldCancelRecording] = useState(false);
  const translateX = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const cancelOpacity = useRef(new Animated.Value(0)).current;
  const { width: screenWidth } = Dimensions.get("window");

  // Touch tracking
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const isLongPressActive = useRef(false);
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);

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
    setShouldCancelRecording(false);
    setIsSwipeToCancel(false);

    // Reset animations
    translateX.setValue(0);
    scale.setValue(1);
    cancelOpacity.setValue(0);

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

      if (!shouldCancelRecording) {
        onStopRecording?.(audioPath);
      } else {
        // Cancel recording - don't send the audio
        setShouldCancelRecording(false);
        setIsSwipeToCancel(false);
      }

      // Reset animations
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(cancelOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  };

  const _cancelRecording = async () => {
    if (isRecording) {
      const res = await stopRecording();
      setIsRecording(false);
      setRecordTime(0);
      setShouldCancelRecording(false);
      setIsSwipeToCancel(false);

      // Reset animations
      Animated.parallel([
        Animated.timing(translateX, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(cancelOpacity, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  };

  const bottomMargin = 30;

  // Touch handlers for swipe-to-cancel
  const handleTouchStart = (event: any) => {
    const { pageX, pageY } = event.nativeEvent;
    touchStartX.current = pageX;
    touchStartY.current = pageY;

    if (isAndroid) {
      requestAudioPermission();
    }
    Utility.sharedInstance.showToast("Hold to record, swipe left to cancel");

    // Start long press timer
    longPressTimer.current = setTimeout(() => {
      isLongPressActive.current = true;
      _startRecording();
    }, 500);
  };

  const handleTouchMove = (event: any) => {
    if (!isLongPressActive.current) return;

    const { pageX } = event.nativeEvent;
    const deltaX = pageX - touchStartX.current;
    const swipeThreshold = -100;

    // Update translateX for visual feedback
    translateX.setValue(Math.max(deltaX, -150));

    if (deltaX < swipeThreshold) {
      // Show cancel UI
      if (!isSwipeToCancel) {
        setIsSwipeToCancel(true);
        setShouldCancelRecording(true);

        // Haptic feedback
        Vibration.vibrate(50);

        // Animate cancel UI
        Animated.parallel([
          Animated.timing(scale, {
            toValue: 0.8,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(cancelOpacity, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start();
      }
    } else {
      // Hide cancel UI
      if (isSwipeToCancel) {
        setIsSwipeToCancel(false);
        setShouldCancelRecording(false);

        // Animate back to normal
        Animated.parallel([
          Animated.timing(scale, {
            toValue: 1,
            duration: 200,
            useNativeDriver: true,
          }),
          Animated.timing(cancelOpacity, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start();
      }
    }
  };

  const handleTouchEnd = (event: any) => {
    // Clear long press timer
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }

    if (isLongPressActive.current) {
      const { pageX } = event.nativeEvent;
      const deltaX = pageX - touchStartX.current;
      const swipeThreshold = -100;

      if (deltaX < swipeThreshold || shouldCancelRecording) {
        _cancelRecording();
      } else {
        _stopRecording();
      }
    }

    isLongPressActive.current = false;
  };

  //keyboard state detection and attachment picker management
  useEffect(() => {
    const keyboardDidShowListener = Keyboard.addListener(
      "keyboardDidShow",
      () => {
        setIsKeyboardOpen(true);
        // Don't auto-hide attachment picker when keyboard opens
      }
    );

    const keyboardDidHideListener = Keyboard.addListener(
      "keyboardDidHide",
      () => {
        setIsKeyboardOpen(false);
      }
    );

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
          justifyContent: "space-between",
          marginHorizontal: 16,
        }}
      >
        <AppView isRow style={styles.inputContainer}>
          <TextInput
            onPressIn={() => setShowAttachmentPicker(false)}
            caretHidden={isRecording}
            cursorColor={theme.themeColor}
            placeholderTextColor={theme.color89}
            style={[
              styles.input,
              { flex: 0.75, height: Math.min(inputHeight, 140) },
            ]}
            placeholder={
              isRecording
                ? `Recording ${formatTime(recordTime)}`
                : "Type something"
            }
            value={inputText}
            onFocus={() => {
              setShowAttachmentPicker(false);
            }}
            onChangeText={setInputText}
            onSubmitEditing={sendMe}
            multiline
            numberOfLines={5}
            onContentSizeChange={(event) =>
              setInputHeight(event.nativeEvent.contentSize.height)
            }
          />
          <TouchableOpacity
            style={{
              marginRight: 15,
              bottom: 8,
              position: "absolute",
              right: 40,
            }}
            onPress={() => {
              setShowAttachmentPicker(!showAttachmentPicker);
            }}
          >
            <Paperclip />
          </TouchableOpacity>
          <TouchableOpacity
            style={{
              marginRight: 15,
              bottom: 8,
              position: "absolute",
              right: 0,
            }}
            onPress={() => handleCamera()}
          >
            <Camera />
          </TouchableOpacity>
        </AppView>
        {inputText == "" ? (
          <View style={{ position: "absolute", right: 0, bottom: 2 }}>
            {/* Cancel UI Overlay */}
            <Animated.View
              style={[
                styles.cancelOverlay,
                {
                  opacity: cancelOpacity,
                  transform: [{ translateX: translateX }],
                },
              ]}
            >
              {/* <View style={styles.cancelContainer}>
                <DeleteIcon color={"#FFFF"} />
              </View> */}
              <AppIcon
                source={require("../../res/assets/png/bin.png")}
                iconstyle={{ width: 40, height: 40 }}
              />
            </Animated.View>

            {/* Record Button with Touch Handlers */}
            <Animated.View
              style={[
                styles.recordButton,
                {
                  backgroundColor: isSwipeToCancel
                    ? "#FF4444"
                    : theme.themeColor,
                  transform: [{ translateX: translateX }, { scale: scale }],
                },
              ]}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
            >
              <View
                style={{
                  padding: 7,
                  borderRadius: 8,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Record width={26} height={26} />
              </View>
            </Animated.View>
          </View>
        ) : (
          <TouchableOpacity
            disabled={inputText == "" ? true : false}
            style={[
              styles.sendButton,
              {
                backgroundColor: theme.themeColor,
                bottom: 2,
                position: "absolute",
                right: 0,
              },
            ]}
            onPress={sendMe}
          >
            <Send width={26} height={26} />
          </TouchableOpacity>
        )}
        {/* <ImagePickerBottomSheet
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
            onClose={() => {
              setShowAttachmentPicker(false);
            }}
            isKeyboardOpen={isKeyboardOpen}
            onImagePickedVideo={handleImagePickedVideo}
            onDocumentPicked={handleDocumentPicked}
            onImagePicked={handleImagePicked}
            bottomHeight={60} //{Math.min(inputHeight, 144)}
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
    padding: 1,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelOverlay: {
    position: "absolute",
    left: -120,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
  },
  cancelContainer: {
    backgroundColor: "#FF4444",
    //backgroundColor: "white",
    //paddingHorizontal: 16,
    //paddingVertical: 8,
    width: 40,
    height: 40,
    borderRadius: 100,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: {
    color: "white",
    fontSize: 14,
    fontWeight: "600",
  },
});
