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
import React, {
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AppIcon, AppView, ImagePickerBottomSheet } from "./commonComponents";
import {
  formatTime,
  isAndroid,
  isIOS,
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
import useStore from "../../src/zustand/store";
import { init } from "i18next";
import { useAppVisibility } from "../hooks/useAppVisibility";
import { useFocusEffect } from "@react-navigation/native";
import CameraSelectionModal from "./CameraSelectionModal";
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
  const { setIsRecordingVoice } = useStore();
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
        "Keyboard open, using zero spacing - KeyboardAvoidingView handles positioning",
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

    // Combine both detection methods for better accuracy
    const isGestureNavigation = isLikelyGestureNavigation || hasGestureArea;

    // For Android 15 (API level 35), we need extra spacing
    if (androidVersion >= 35) {
      // If gesture navigation is enabled, we need more spacing
      const baseSpacing = isGestureNavigation ? 80 : 55;
      const spacing = Math.max(safeAreaBottom, baseSpacing);
      console.log(
        `Android 15+ detected, gesture nav: ${isGestureNavigation}, using spacing:`,
        spacing,
      );
      return spacing;
    }

    // For other Android versions, use safe area with minimum padding
    // If gesture navigation is enabled, we need more spacing
    const baseSpacing = isGestureNavigation ? 25 : 8;
    const spacing = Math.max(safeAreaBottom, baseSpacing);
    console.log(
      `Other Android version, gesture nav: ${isGestureNavigation}, using spacing:`,
      spacing,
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
  const [showCameraSelectionModal, setShowCameraSelectionModal] =
    useState(false);
  // Touch tracking
  const touchStartX = useRef(0);
  const touchStartY = useRef(0);
  const isLongPressActive = useRef(false);
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);
  const { isForeground } = useAppVisibility();
  const appState = useRef(AppState.currentState);

  const { CallState } = NativeModules;

  useFocusEffect(
    useCallback(() => {
      let subscription: any;

      const initCall = async () => {
        if (Platform.OS !== "android") return;

        const granted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
        );

        if (!granted) {
          console.log("READ_PHONE_STATE permission denied");
          return;
        }

        // Initial state check
        const onCall = await CallState.isAnyCallActive();
        setRecordingDisabled(onCall);

        CallState.startListening();

        const eventEmitter = new NativeEventEmitter(CallState);

        subscription = eventEmitter.addListener(
          "CallStatusChanged",
          (state) => {
            console.log("Call state:", state);

            if (state === "Offhook" || state === "Ringing") {
              setRecordingDisabled(true);
            } else {
              setRecordingDisabled(false);
            }
          },
        );
      };

      initCall();

      return () => {
        if (subscription) subscription.remove();
        CallState?.stopListening();
      };
    }, []),
  );

  const checkCurrentCallState = async () => {
    if (Platform.OS !== "android") return;

    const granted = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
    );

    if (!granted) return;

    const onCall = await CallState.isAnyCallActive();
    setRecordingDisabled(onCall);
  };

  // Listen for app state changes to detect when user returns from settings
  useEffect(() => {
    const handleAppStateChange = (nextAppState: any) => {
      if (
        appState.current.match(/inactive|background/) &&
        nextAppState === "active"
      ) {
        // App has come to the foreground, check call state
        //initCall();
        checkCurrentCallState();
      }
      appState.current = nextAppState;
    };

    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange,
    );
    return () => subscription?.remove();
  }, []);

  // const initCall = async () => {
  //   if (Platform.OS === "android") {
  //     // Check if permission is already granted
  //     let granted = await PermissionsAndroid.check(
  //       PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE,
  //     );
  //     // if (!granted) {
  //     //   const res = await PermissionsAndroid.request(
  //     //     PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE
  //     //   );
  //     //   granted = res === PermissionsAndroid.RESULTS.GRANTED;
  //     // }

  //     if (!granted) {
  //       Logger.log("READ_PHONE_STATE permission denied");
  //       return;
  //     }
  //     if (granted) {
  //       // Initial check
  //       Logger.log("READ_PHONE_STATE permission already granted");
  //       Logger.log("CallState", CallState);

  //       const onCall = await CallState.isAnyCallActive();
  //       Logger.log("onCall", onCall);
  //       setRecordingDisabled(onCall);

  //       //await new Promise((resolve) => setTimeout(resolve, 300));
  //       // Start listening for updates
  //       CallState.startListening();

  //       const eventEmitter = new NativeEventEmitter(CallState);
  //       const subscription = eventEmitter.addListener(
  //         "CallStatusChanged",
  //         (state) => {
  //           Logger.log("callstate changed", state);
  //           if (["Offhook", "Ringing"].includes(state)) {
  //             setRecordingDisabled(true);
  //           } else if (state === "Idle") {
  //             setRecordingDisabled(false);
  //           }
  //         },
  //       );

  //       return () => {
  //         subscription.remove();
  //         CallState.stopListening();
  //       };
  //     }
  //   }
  // };

  const sendMe = () => {
    sendMessage(inputText);
    setInputText("");
  };

  const handleCameraSelection = (type: string) => {
    setShowCameraSelectionModal(false);
    if (type === "photo") {
      openCamera();
    } else if (type === "video") {
      openVideo();
    }
  };

  const handleCamera = async () => {
    setShowCameraSelectionModal(true);
    //onPressAttachment();
  };

  const openCamera = async () => {
    if (isAndroid) {
      const isPermissionGranted = await requestAllPermissions();
      if (!isPermissionGranted) {
        return;
      }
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
          ],
        );
      }
    }
  };

  const openVideo = async () => {
    if (isAndroid) {
      const isPermissionGranted = await requestAllPermissions();
      if (!isPermissionGranted) {
        return;
      }
    }
    try {
      const result = await ImageCropPicker.openCamera({
        mediaType: "video",
        //cropping: true,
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
          ],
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
    setIsRecordingVoice(true);
    setIsRecording(true);
    setShouldCancelRecording(false);
    setIsSwipeToCancel(false);

    // Reset animations
    translateX.setValue(0);
    scale.setValue(1);
    cancelOpacity.setValue(0);

    const path = await startRecording((pos: any) => {
      Logger.log("possss", pos);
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
        setIsRecordingVoice(false);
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
        setIsRecordingVoice(false);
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
    _stopAnyOngoingAudioPlayback();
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
          "Please enable microphone permissions in Settings to continue.",
          [
            {
              text: "Cancel",
              style: "cancel",
            },
            {
              text: "Open Settings",
              onPress: () => Linking.openSettings(),
            },
          ],
        );
        return;
      } else {
        setTimeout(() => {
          _startRecording();
        }, 500);
        // const hasAllAccess = await AllFilesPermission.isPermissionGranted();
        // Logger.log("hasAllAccess", hasAllAccess);
        // if (!hasAllAccess) {
        //   Alert.alert(
        //     "All Files Access Required",
        //     "To manage media folders properly, please enable 'All Files Access' permission in settings.",
        //     [
        //       {
        //         text: "Cancel",
        //         style: "cancel",
        //         onPress: () => {},
        //       },
        //       {
        //         text: "Open Settings",
        //         onPress: () => AllFilesPermission.openPermissionSettings(),
        //       },
        //     ]
        //   );
        //   return;
        // }
      }

      // Only start recording if permissions are granted
      if (res) {
        // _startRecording();
        // );
        // Start long press timer - increase delay to ensure it's a proper long press
        // longPressTimer.current = setTimeout(() => {
        //   isLongPressActive.current = true;
        //   _startRecording();
        //   isReadyToRecord.current = false;
        // }, 800); // Increased from 500ms to 800ms for better long press detection
      }
    } else {
      _startRecording();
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
      },
    );

    const keyboardDidHideListener = Keyboard.addListener(
      "keyboardDidHide",
      () => {
        setIsKeyboardOpen(false);
      },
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
      handleAppStateChange,
    );
    return () => subscription?.remove();
  }, [isRecording]);

  const _stopAnyOngoingAudioPlayback = async () => {
    try {
      // Use AudioPlayerProvider's stop function with reset=true to reset positions
      await stopAudioPlayer(true);
      Logger.log(
        "Stopped any ongoing audio playback and reset UI state due to app state change",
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
          paddingBottom: Platform.OS === "android" ? 4 : 0,
          marginBottom: isIOS ? 50 : getBottomSpacing(),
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
                //height: Math.max(inputHeight, 44),
                paddingVertical: isIOS ? 14 : 10,
              },
            ]}
            allowFontScaling={false}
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
              bottom: isIOS ? 2 : -2,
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
              bottom: isIOS ? 12 : 8,
              position: "absolute",
              right: 0,
            }}
            onPress={() => handleCamera()}
          >
            {isRecording ? null : <Camera />}
          </TouchableOpacity>
        </AppView>
        {inputText == "" ? (
          <TouchableOpacity
            style={[
              styles.recordButton,
              {
                //height: isAndroid ? phoneWidth * 0.11 : phoneWidth * 0.1,
                width: phoneWidth * 0.1,
                backgroundColor: theme.themeColor,
                position: "absolute",
                bottom: isIOS ? 2 : 5,
                right: 0,
              },
            ]}
            onPress={isRecording ? _stopRecording : handleTouchStart}
            //onTouchMove={handleTouchMove}
            //onTouchEnd={handleTouchEnd}
          >
            {isRecording ? (
              <Send width={26} height={26} />
            ) : (
              <Record width={26} height={26} />
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            disabled={inputText == "" ? true : false}
            style={[
              styles.sendButton,
              {
                backgroundColor: theme.themeColor,
                bottom: isIOS ? 0 : 4,
                position: "absolute",
                //height: isAndroid ? phoneWidth * 0.11 : phoneWidth * 0.1,
                width: phoneWidth * 0.1,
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
            onPressCamera={handleCamera}
            visible={showAttachmentPicker}
            onClose={onPressAttachment}
            isKeyboardOpen={isKeyboardOpen}
            onImagePickedVideo={handleImagePickedVideo}
            onDocumentPicked={handleDocumentPicked}
            onImagePicked={handleImagePicked}
            bottomHeight={isIOS ? 90 : 60} //{Math.min(inputHeight, 144)}
          />
        </KeyboardAvoidingView>
      )}
      <CameraSelectionModal
        visible={showCameraSelectionModal}
        onClose={() => setShowCameraSelectionModal(false)}
        onSelect={handleCameraSelection}
      />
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
    padding: isIOS ? 10 : 7,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  recordButton: {
    padding: isIOS ? 10 : 7,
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
