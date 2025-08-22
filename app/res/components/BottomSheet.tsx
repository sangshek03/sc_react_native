import BottomSheet, {
  BottomSheetView,
  BottomSheetBackdrop,
} from "@gorhom/bottom-sheet";
import React, {
  forwardRef,
  useCallback,
  useMemo,
  useRef,
  useState,
  useImperativeHandle,
} from "react";
import {
  TouchableOpacity,
  Keyboard,
  StyleSheet,
  ViewStyle,
} from "react-native";
import { phoneWidth } from "../Helper";
import CrossIcon from "../assets/svg/sheetcross.svg";

export interface BottomModalMethods {
  open: () => void;
  close: () => void;
}

export interface BottomModalProps {
  children: React.ReactNode;
  height: number;
  openDuration?: number;
  closeOnPressMask?: boolean;
  onClose?: () => void;
  onOpen?: () => void;
  heightOffset?: number;
}

export const BottomModal = forwardRef<BottomModalMethods, BottomModalProps>(
  (
    {
      children,
      height,
      openDuration,
      closeOnPressMask = true,
      onClose,
      onOpen,
      heightOffset = 20,
    },
    externalRef
  ) => {
    const [isVisible, setIsVisible] = useState(false);
    const bottomSheetRef = useRef<BottomSheet>(null);

    const snapPoints = useMemo(
      () => [height - heightOffset],
      [height, heightOffset]
    );

    const handleSheetChanges = useCallback(
      (index: number) => {
        setIsVisible(index !== -1);
        if (index === -1) {
          onClose?.();
        } else {
          onOpen?.();
        }
      },
      [onClose, onOpen]
    );

    useImperativeHandle(externalRef, () => ({
      open: () => {
        bottomSheetRef.current?.expand();
      },
      close: () => {
        bottomSheetRef.current?.close();
      },
    }));

    const renderBackdrop = useCallback(
      (props: any) => (
        <BottomSheetBackdrop
          {...props}
          disappearsOnIndex={-1}
          appearsOnIndex={0}
          pressBehavior={closeOnPressMask ? "close" : "none"}
        />
      ),
      [closeOnPressMask]
    );

    return (
      <>
        {/* {isVisible && (
          <TouchableOpacity
            style={styles.crossButton}
            onPress={() => {
              Keyboard.dismiss();
              bottomSheetRef.current?.close();
            }}
          >
            <CrossIcon />
          </TouchableOpacity>
        )} */}

        <BottomSheet
          ref={bottomSheetRef}
          index={-1}
          snapPoints={snapPoints}
          onChange={handleSheetChanges}
          enableDynamicSizing={false}
          enablePanDownToClose={true}
          backgroundStyle={{ backgroundColor: "#fff" }}
          handleIndicatorStyle={{ backgroundColor: "#fff" }}
          //wrapperStyle={{ backgroundColor: "#00000099" }}
          containerStyle={{
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
          }}
          backdropComponent={renderBackdrop}
          animateOnMount={true}
          // animationConfigs={{
          //   duration: 100,
          //   damping: 50,
          //   mass: 0.3,
          //   stiffness: 121.6,
          //   overshootClamping: true,
          //   restDisplacementThreshold: 0.3,
          //   restSpeedThreshold: 0.3,
          // }}
        >
          {children}
        </BottomSheet>
      </>
    );
  }
);

// Style for close (cross) button
const styles = StyleSheet.create({
  crossButton: {
    position: "absolute",
    alignSelf: "center",
    bottom: 20, // fallback default
    backgroundColor: "white",
    borderRadius: 20,
    padding: 8,
    shadowColor: "#000",
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
    left: phoneWidth / 2 - 20,
    zIndex: 10000,
  } as ViewStyle,
});
