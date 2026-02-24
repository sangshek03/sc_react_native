import React, { useRef, useEffect } from "react";
import { View, StyleSheet, Animated, Alert, Linking } from "react-native";
import MediaOption from "./MediaOptions";
import { cameraIcon, documentIcon, galleryIcon } from "../assets/Assets";
import {
  DocumentPickerResponse,
  pick,
  types,
} from "@react-native-documents/picker";
import ImageCropPicker, {
  Image as PickerImage,
} from "react-native-image-crop-picker";

import { isAndroid, isIOS, Logger, phoneWidth } from "../Helper";
import Utility, { requestAllPermissions } from "../../src/utils/Utility";
import useStore from "../../src/zustand/store";
import { removeData, saveData } from "../../src/utils/storage";

interface MediaPickerBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  type?: string;
  isDocument?: boolean;
  isKeyboardOpen?: boolean;
  onImagePicked?: (result: PickerImage) => void;
  onImagePickedVideo?: (result: DocumentPickerResponse[]) => void;
  onDocumentPicked?: (result: DocumentPickerResponse[]) => void;
  bottomHeight: number;
  onPressCamera: () => void;
}

const MediaBottomSheet: React.FC<MediaPickerBottomSheetProps> = ({
  visible,
  onClose,
  type,
  isDocument,
  isKeyboardOpen = false,
  onImagePicked,
  onImagePickedVideo,
  onDocumentPicked,
  bottomHeight,
  onPressCamera,
}) => {
  const slideAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(slideAnim, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [250, 0], // slides from bottom
  });
  const { setIsPickingMedia } = useStore();
  const handleCamera = async () => {
    onPressCamera();
    // if (isAndroid) {
    //   const isPermissionGranted = await requestAllPermissions();
    //   if (!isPermissionGranted) {
    //     return;
    //   }
    // }
    // try {
    //   const result = await ImageCropPicker.openCamera({
    //     mediaType: "photo",
    //     cropping: true,
    //     width: 400,
    //     height: 400,
    //   });
    //   onImagePicked?.(result);
    // } catch (error) {
    //   Logger.log("err", error);
    //   const message = error;
    //   if (message?.toString().includes("User did not grant camera")) {
    //     Alert.alert(
    //       "Permission Needed",
    //       "Please enable camera permission in Settings to continue.",
    //       [
    //         { text: "Cancel", style: "cancel" },
    //         { text: "Open Settings", onPress: () => Linking.openSettings() },
    //       ]
    //     );
    //   }
    //   // Handle cancellation or error
    // }
    // onClose();
  };

  const pickImageVideo = async () => {
    saveData("isPickingMedia", JSON.stringify(true));
    if (isAndroid) {
      const isPermissionGranted = await requestAllPermissions();
      if (!isPermissionGranted) {
        return;
      }
    }

    try {
      const pickerResult = await pick({
        allowMultiSelection: true,
        type: [types.images, types.video],
        cropping: true,
      });
      console.log(pickerResult);
      onImagePickedVideo?.(pickerResult);
    } catch (error) {
      removeData("isPickingMedia");
      // Handle cancellation or error
    }
    onClose();
  };

  const pickDocument = async () => {
    saveData("isPickingMedia", JSON.stringify(true));
    if (isAndroid) {
      const isPermissionGranted = await requestAllPermissions();
      if (!isPermissionGranted) {
        return;
      }
    }
    try {
      const pickerResult = await pick({
        allowMultiSelection: true,
        type: [
          types.doc,
          types.pdf,
          types.docx,
          types.xlsx,
          types.xls,
          types.csv,
          types.plainText,
        ],
      });
      console.log(pickerResult);
      onDocumentPicked?.(pickerResult);
    } catch (error) {
      Logger.log("document error", error);
      removeData("isPickingMedia");
      // Handle cancellation or error
    }
    onClose();
  };

  // Conditional positioning based on keyboard state
  const containerStyle = isKeyboardOpen
    ? [styles.container, styles.keyboardLayerPosition]
    : [styles.container, styles.inputTopPosition];

  return (
    <View
      style={
        isKeyboardOpen
          ? styles.keyboardLayerWrapper
          : [
              styles.inputTopWrapper,
              { bottom: bottomHeight === undefined ? 50 : bottomHeight + 5 },
            ]
      }
    >
      <Animated.View
        style={[
          containerStyle,
          { transform: [{ translateY }] },
          { opacity: slideAnim },
        ]}
        pointerEvents={visible ? "auto" : "none"}
      >
        <View style={styles.row}>
          <MediaOption
            iconName={galleryIcon}
            label="Gallery"
            color="white"
            onPress={() => pickImageVideo()}
          />
          <MediaOption
            iconName={cameraIcon}
            label="Camera"
            color="white"
            onPress={() => handleCamera()}
          />
          <MediaOption
            iconName={documentIcon}
            label="Documents"
            color="white"
            onPress={() => pickDocument()}
          />
        </View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: "#E9DFFF",
    //borderTopWidth: 1,
    borderTopColor: "#ddd",
    paddingVertical: 12,
    borderRadius: 10,
    bottom: 20,
    width: phoneWidth - 30,
    alignSelf: "center",
    justifyContent: "center",
  },
  // When keyboard is open - position on keyboard layer
  keyboardLayerWrapper: {
    position: "relative",
    bottom: 0,
    left: 0,
    right: 0,
    top: isIOS ? -25 : 19,
    zIndex: 9999, // Higher z-index to appear above keyboard
    elevation: 9999, // For Android
  },
  keyboardLayerPosition: {
    // Position above keyboard
    marginBottom: 0,
  },
  // When keyboard is closed - position on top of ChatTextInput
  inputTopWrapper: {
    position: "absolute",
    //bottom: 60, // Position above the ChatTextInput
    left: 0,
    right: 0,
    zIndex: 999,
    elevation: 9999, // For Android
  },
  inputTopPosition: {
    // Position above input
    marginBottom: 0,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-around",
    // marginBottom: 20,
  },

  iconWrapper: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: "center",
    alignItems: "center",
  },
});

export default MediaBottomSheet;
