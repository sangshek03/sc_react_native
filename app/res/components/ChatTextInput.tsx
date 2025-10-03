import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  View,
  Animated,
  Dimensions,
  Alert,
  Linking,
  AppState,
  PermissionsAndroid,
  SafeAreaView,
} from "react-native";
import React, { useContext, useEffect, useRef, useState } from "react";
import { AppIcon, AppView, ImagePickerBottomSheet } from "./commonComponents";
import {
  formatTime,
  isAndroid,
  Logger,
  phoeHeight,
  phoneWidth,
} from "../Helper";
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
import Utility, { requestAllPermissions } from "../../src/utils/Utility";
import { requestAudioPermission } from "../../src/utils/permissionHandler";
import { startRecording, stopRecording } from "../../src/utils/audioUtils";
import { Vibration } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAudioPlayer } from "./AudioPlayerProvider";
import { NativeModules, NativeEventEmitter } from "react-native";
const { CallState } = NativeModules;

const ChatTextInput = (props: any) => {
  const {
    sendMessage,
    handleImagePickedVideo,
    handleImagePicked,
    handleDocumentPicked,
    onFocus,
    onStopRecording,
    onPressAttachment,
    showAttachmentPicker,
    activeOpacity,
    onChangeText,
  } = props;

  // Function to get dynamic bottom spacing for different Android versions
  const getBottomSpacing = () => {
    if (Platform.OS !== "android") {
      return useSafeAreaInsets().bottom;
    }

    const safeAreaBottom = useSafeAreaInsets().bottom;
    const androidVersion = Platform.Version;

    // When keyboard is open, eliminate bottom spacing completely
    if (isKeyboardOpen) {
      // KeyboardAvoidingView handles positioning when keyboard is open
      console.log(
        "Keyboard open, using zero spacing - KeyboardAvoidingView handles positioning"
      );
      return 0;
    }

    // When keyboard is closed, use version-specific spacing
    // Check if gesture navigation is likely enabled (safe area bottom is very small or zero)
    const isLikelyGestureNavigation = safeAreaBottom <= 8;

    // Additional check: if safe area is very small and we're on a modern Android version
    const screenHeight = Dimensions.get("window").height;
    const screenData = Dimensions.get("screen");
    const hasGestureArea = screenData.height - screenHeight > 0;

    console.log(
      "Screen dimensions - Window height:",
      screenHeight,
      "Screen height:",
      screenData.height,
      "Has gesture area:",
      hasGestureArea
    );

    // Combine both detection methods for better accuracy
    const isGestureNavigation = isLikelyGestureNavigation || hasGestureArea;

    // For Android 15 (API level 35), we need extra spacing
    if (androidVersion >= 35) {
      // If gesture navigation is enabled, we need more spacing
      const baseSpacing = isGestureNavigation ? 80 : 55;
      const spacing = Math.max(safeAreaBottom, baseSpacing);
      console.log(
        `Android 15+ detected, gesture nav: ${isGestureNavigation}, using spacing:`,
        spacing
      );
      return spacing;
    }

    // For other Android versions, use safe area with minimum padding
    // If gesture navigation is enabled, we need more spacing
    const baseSpacing = isGestureNavigation ? 25 : 8;
    const spacing = Math.max(safeAreaBottom, baseSpacing);
    console.log(
      `Other Android version, gesture nav: ${isGestureNavigation}, using spacing:`,
      spacing
    );
    return spacing;
  };

  const [inputText, setInputText] = useState("");
  //const [showAttachmentPicker, setShowAttachmentPicker] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const theme = useContext(ThemeContext);
  const [isRecording, setIsRecording] = useState(false);
  const [recordTime, setRecordTime] = useState(0);
  const [audioPath, setAudioPath] = useState("");
  const sheetRef = useRef<BottomModalMethods>(null);
  const [inputHeight, setInputHeight] = useState(44);
  const { stop: stopAudioPlayer } = useAudioPlayer();

  // Swipe-to-cancel states
  const [isSwipeToCancel, setIsSwipeToCancel] = useState(false);
  const [shouldCancelRecording, setShouldCancelRecording] = useState(false);
  const translateX = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(1)).current;
  const cancelOpacity = useRef(new Animated.Value(0)).current;
  const { width: screenWidth } = Dimensions.get("window");
  const [recordingDisabled, setRecordingDisabled] = useState(false);

  // Touch tracking
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const isLongPressActive = useRef(false);
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const init = async () => {
      if (Platform.OS === "android") {
        // Check if permission is already granted
        const granted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE
        );
        if (granted) {
          // ✅ Initial check
          Logger.log("READ_PHONE_STATE permission already granted");
          Logger.log("CallState", CallState);
          const onCall = await CallState.isOnCall();
          Logger.log("onCall", onCall);
          setRecordingDisabled(onCall);

          // ✅ Start listening for updates
          CallState.startListening();

          const eventEmitter = new NativeEventEmitter(CallState);
          const subscription = eventEmitter.addListener(
            "CallStatusChanged",
            (state) => {
              Logger.log("state", state);
              if (state === "Offhook" || state === "Ringing") {
                setRecordingDisabled(true);
              } else if (state === "Idle") {
                setRecordingDisabled(false);
              }
            }
          );

          return () => {
            subscription.remove();
            CallState.stopListening();
          };
        }
      }
    };

    init();
  }, []);
  const sendMe = () => {
    sendMessage(inputText);
    setInputText("");
  };

  const handleCamera = async () => {
    const permission = await requestAllPermissions();
    if (!permission) {
      return;
    }
    try {
      const result = await ImageCropPicker.openCamera({
        mediaType: "photo",
        cropping: true,
        width: 400,
        height: 400,
      });
      if (result) {
        Logger.log("result", result);
        handleImagePicked?.(result);
      }
    } catch (error) {
      const message = error;
      if (message?.toString().includes("User did not grant camera")) {
        Alert.alert(
          "Permission Needed",
          "Please enable camera permission in Settings to continue.",
          [
            { text: "Cancel", style: "cancel" },
            { text: "Open Settings", onPress: () => Linking.openSettings() },
          ]
        );
      }
    }

    //setShowAttachmentPicker(false);
  };

  const _startRecording = async () => {
    // // Don't start recording if user has already swiped to cancel
    // if (shouldCancelRecording) {
    //   Logger.log("Recording cancelled due to swipe gesture");
    //   return;
    // }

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
      try {
        const res = await stopRecording();
        Logger.log("resssss", res);
        setIsRecording(false);
        setRecordTime(0);

        if (!shouldCancelRecording) {
          onStopRecording?.(audioPath, recordTime);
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
      } catch (error) {
        // Handle recording stop errors gracefully
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        if (
          !errorMessage.includes("Recorder not started") &&
          !errorMessage.includes("path is unavailable") &&
          !errorMessage.includes("Recorder not started or path is unavailable")
        ) {
          Logger.log("Error stopping recording:", error);
        } else {
          Logger.log("No active recording to stop - this is normal");
        }
        // Reset state even if stop failed
        setIsRecording(false);
        setRecordTime(0);
        setShouldCancelRecording(false);
        setIsSwipeToCancel(false);
      }
    }
  };

  const _cancelRecording = async () => {
    if (isRecording) {
      try {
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
      } catch (error) {
        // Handle recording stop errors gracefully
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        if (
          !errorMessage.includes("Recorder not started") &&
          !errorMessage.includes("path is unavailable") &&
          !errorMessage.includes("Recorder not started or path is unavailable")
        ) {
          Logger.log("Error canceling recording:", error);
        } else {
          Logger.log("No active recording to cancel - this is normal");
        }
        // Reset state even if stop failed
        setIsRecording(false);
        setRecordTime(0);
        setShouldCancelRecording(false);
        setIsSwipeToCancel(false);
      }
    }
  };
  const sdkVersion = Platform.Version;

  const bottomMargin = 80;
  const touchStartTime = useRef<number>(0);
  const isReadyToRecord = useRef(true);
  const { AllFilesPermission } = NativeModules;

  // Touch handlers for swipe-to-cancel
  const handleTouchStart = async () => {
    touchStartTime.current = Date.now();
    if (recordingDisabled) {
      Utility.sharedInstance.showToast("You cannot record during a call.");
      return;
    }
    // if (!isReadyToRecord.current) {
    //   return;
    // }
    //const { pageX, pageY } = event.nativeEvent;
    //touchStartX.current = pageX;
    // touchStartY.current = pageY;

    if (isAndroid) {
      const res = await requestAudioPermission();
      Logger.log("res audio permission", res);
      if (!res) {
        Alert.alert(
          "Permission Needed",
          "Please enable microphone and phone state permissions in Settings to continue.",
          [
            {
              text: "Cancel",
              style: "cancel",
            },
            {
              text: "Open Settings",
              onPress: () => Linking.openSettings(),
            },
          ]
        );
        return;
      } else {
        const hasAllAccess = await AllFilesPermission.isPermissionGranted();
        Logger.log("hasAllAccess", hasAllAccess);
        if (!hasAllAccess) {
          Alert.alert(
            "All Files Access Required",
            "To manage media folders properly, please enable 'All Files Access' permission in settings.",
            [
              {
                text: "Cancel",
                style: "cancel",
                onPress: () => {},
              },
              {
                text: "Open Settings",
                onPress: () => AllFilesPermission.openPermissionSettings(),
              },
            ]
          );
          return;
        }
      }

      // Only start recording if permissions are granted
      if (res) {
        _startRecording();
        // Utility.sharedInstance.showToast(
        //   "Hold to record, swipe left to cancel"
        // );

        // Start long press timer - increase delay to ensure it's a proper long press
        // longPressTimer.current = setTimeout(() => {
        //   isLongPressActive.current = true;
        //   _startRecording();
        //   isReadyToRecord.current = false;
        // }, 800); // Increased from 500ms to 800ms for better long press detection
      }
    }
  };

  const handleTouchMove = (event: any) => {
    if (recordingDisabled) {
      //Utility.sharedInstance.showToast("You cannot record during a call.");
      return;
    }
    // Allow swipe gestures even if long press hasn't completed yet
    // This provides better UX by showing swipe feedback immediately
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
    if (recordingDisabled) {
      Utility.sharedInstance.showToast("You cannot record during a call.");
      return;
    }
    const touchDuration = Date.now() - touchStartTime.current;

    // Always clear the long press timer
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }

    // Ignore short taps
    if (touchDuration < 800) {
      return;
    }

    // Only handle recording stop/cancel if we actually started recording (long press completed)
    if (isLongPressActive.current) {
      const { pageX } = event.nativeEvent;
      const deltaX = pageX - touchStartX.current;
      const swipeThreshold = -100;

      if (deltaX < swipeThreshold || shouldCancelRecording) {
        _cancelRecording();
      } else {
        _stopRecording();
      }
      isLongPressActive.current = false;
      isReadyToRecord.current = true;
    } else {
      // If user lifted finger before long press completed, just reset state
      // This prevents accidental recording on quick taps
      setIsSwipeToCancel(false);
      setShouldCancelRecording(false);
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
      // Stop any ongoing recording when component unmounts
      if (isRecording) {
        _stopRecording();
      }
    };
  }, [isRecording]);

  // Stop recording and audio playback when app goes to background
  useEffect(() => {
    const handleAppStateChange = (nextAppState: string) => {
      if (nextAppState === "background" || nextAppState === "inactive") {
        if (isRecording) {
          _stopRecording();
        }
        // Also stop any ongoing audio playback
        _stopAnyOngoingAudioPlayback();
      }
    };

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange
    );
    return () => subscription?.remove();
  }, [isRecording]);

  const _stopAnyOngoingAudioPlayback = async () => {
    try {
      // Use AudioPlayerProvider's stop function with reset=true to reset positions
      await stopAudioPlayer(true);
      Logger.log(
        "Stopped any ongoing audio playback and reset UI state due to app state change"
      );
    } catch (error) {
      Logger.log("Error stopping audio playback:", error);
    }
  };

  return (
    <SafeAreaView style={{}}>
      <AppView
        isRow
        style={{
          // alignItems: "center",
          //alignSelf: "center",
          //position: "absolute",
          //bottom: 0,
          paddingBottom: Platform.OS === "android" ? 4 : 0,
          marginBottom: getBottomSpacing(),
          justifyContent: "space-between",
          marginHorizontal: 16,
        }}
      >
        <AppView isRow style={styles.inputContainer}>
          {isRecording ? (
            <TouchableOpacity onPress={() => _cancelRecording()}>
              <AppIcon
                source={require("../../res/assets/png/bin.png")}
                iconstyle={{ marginLeft: 10, width: 30, height: 30 }}
              />
            </TouchableOpacity>
          ) : null}
          <TextInput
            editable={!isRecording}
            onPressIn={onFocus}
            caretHidden={isRecording}
            cursorColor={theme.themeColor}
            placeholderTextColor={isRecording ? "green" : theme.color89}
            style={[
              styles.input,
              {
                color: "#000",
                flex: 0.75,
                fontWeight: isRecording ? "bold" : "normal",
                height: Math.min(inputHeight, 140),
              },
            ]}
            placeholder={
              isRecording ? `Recording ${formatTime(recordTime)}` : "Message"
            }
            value={inputText}
            onFocus={onFocus}
            onChangeText={(text) => {
              setInputText(text);
              onChangeText?.(text);
            }}
            onSubmitEditing={sendMe}
            multiline
            numberOfLines={5}
            onContentSizeChange={(event) =>
              setInputHeight(event.nativeEvent.contentSize.height)
            }
          />
          <TouchableOpacity
            disabled={isRecording}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={{
              marginRight: 15,
              bottom: 0,
              position: "absolute",
              right: 30,
              zIndex: 999,
              padding: 10,
            }}
            onPress={onPressAttachment}
          >
            {isRecording ? null : <Paperclip />}
          </TouchableOpacity>
          <TouchableOpacity
            disabled={isRecording}
            style={{
              marginRight: 15,
              bottom: 8,
              position: "absolute",
              right: 0,
            }}
            onPress={() => handleCamera()}
          >
            {isRecording ? null : <Camera />}
          </TouchableOpacity>
        </AppView>
        {inputText == "" ? (
          <View style={{ position: "absolute", right: 0, bottom: 2 }}>
            {/* Cancel UI Overlay */}

            {/* Record Button with Touch Handlers */}
            <TouchableOpacity
              style={[
                styles.recordButton,
                {
                  backgroundColor: isSwipeToCancel
                    ? "#FF4444"
                    : theme.themeColor,
                  transform: [{ translateX: translateX }, { scale: scale }],
                },
              ]}
              onPress={isRecording ? _stopRecording : handleTouchStart}
              //onTouchMove={handleTouchMove}
              //onTouchEnd={handleTouchEnd}
            >
              <View
                style={{
                  padding: 7,
                  borderRadius: 8,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {isRecording ? (
                  <Send width={26} height={26} />
                ) : (
                  <Record width={26} height={26} />
                )}
              </View>
            </TouchableOpacity>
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
            onPress={() => {
              sendMe();
              setInputHeight(44);
            }}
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
            onClose={onPressAttachment}
            isKeyboardOpen={isKeyboardOpen}
            onImagePickedVideo={handleImagePickedVideo}
            onDocumentPicked={handleDocumentPicked}
            onImagePicked={handleImagePicked}
            bottomHeight={60} //{Math.min(inputHeight, 144)}
          />
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
};

export default ChatTextInput;

const styles = StyleSheet.create({
  inputContainer: {
    width: phoneWidth - 85,
    //height: 44,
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
