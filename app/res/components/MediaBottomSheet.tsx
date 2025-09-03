import React, { useRef,useEffect } from "react";
import { View, StyleSheet, Modal, TouchableOpacity, KeyboardAvoidingView, Platform,Keyboard, Animated, Dimensions} from "react-native";
import BottomSheet from "@gorhom/bottom-sheet";
import MediaOption from "./MediaOptions"
import {
  BottomModal,
  BottomModalMethods,
} from "./BottomSheet";
import { cameraIcon, documentIcon, galleryIcon } from "../assets/Assets";


interface MediaPickerBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  type?: string;
  isDocument?: boolean;
  isKeyboardOpen?: boolean;
  ref: any;
}

const MediaBottomSheet: React.FC<MediaPickerBottomSheetProps> = ({ visible, onClose, type, isDocument, isKeyboardOpen = false, ref }) => {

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


  // Conditional positioning based on keyboard state
  const containerStyle = isKeyboardOpen 
    ? [styles.container, styles.keyboardLayerPosition]
    : [styles.container, styles.inputTopPosition];

  return (
    <View style={isKeyboardOpen ? styles.keyboardLayerWrapper : styles.inputTopWrapper}>
      <Animated.View
        style={[
          containerStyle,
          { transform: [{ translateY }] },
          { opacity: slideAnim },
          
        ]}
        pointerEvents={visible ? "auto" : "none"}
      >      
        <View style={styles.row}>
          <MediaOption iconName={galleryIcon} label="Gallery" color="white" onPress={() => onClose()} />
          <MediaOption iconName={cameraIcon} label="Camera" color="white" onPress={() => onClose()} />
          <MediaOption iconName={documentIcon} label="Document" color="white" onPress={() => onClose()} />
        </View>
      </Animated.View>
    </View>
  );


};

const styles = StyleSheet.create({
  container: {
     backgroundColor: "rgba(240,240,240)",
    borderTopWidth: 1,
    borderTopColor: "#ddd",
    paddingVertical: 20,
    borderTopLeftRadius:20,
    borderTopRightRadius:20,
    justifyContent:'center',
    // backgroundColor: "rgba(0,0,0,0.1)",
  },
  // When keyboard is open - position on keyboard layer
  keyboardLayerWrapper: {
    position:'relative',
     bottom: 0,
    left: 0,
    right: 0,
    zIndex: 9999, // Higher z-index to appear above keyboard
    elevation: 9999, // For Android
  },
  keyboardLayerPosition: {
    // Position above keyboard
    marginBottom: 0,
  },
  // When keyboard is closed - position on top of ChatTextInput
  inputTopWrapper: {
    position: 'absolute',
    bottom: 60, // Position above the ChatTextInput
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
