import React, { createContext, useContext, useState, ReactNode } from "react";
import {
  Modal,
  StyleSheet,
  Dimensions,
  View,
  ActivityIndicator,
} from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  runOnJS,
} from "react-native-reanimated";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

type ContextType = {
  showImagePreview: (url: string) => void;
};

const ImagePreviewContext = createContext<ContextType>({
  showImagePreview: () => {},
});

export const useImagePreview = () => useContext(ImagePreviewContext);

const AnimatedImage = Animated.createAnimatedComponent(Animated.Image);

function ImagePreviewProvider({ children }: { children: ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(true);

  // Shared values
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);

  // ✅ Pinch gesture
  const pinch = Gesture.Pinch()
    .onStart(() => {
      savedScale.value = scale.value;
    })
    .onUpdate((e) => {
      scale.value = Math.max(1, Math.min(savedScale.value * e.scale, 5));
    })
    .onEnd(() => {
      if (scale.value < 1) scale.value = withTiming(1);
    });

  // ✅ Pan gesture (only active when zoomed in)
  const pan = Gesture.Pan()
    .onUpdate((e) => {
      if (scale.value > 1) {
        translateX.value = e.translationX;
        translateY.value = e.translationY;
      }
    })
    .onEnd(() => {
      if (scale.value <= 1) {
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
      }
    });

  // ✅ Double tap to zoom
  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1) {
        scale.value = withTiming(1);
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
      } else {
        scale.value = withSpring(2); // zoom in
      }
    });

  // ✅ Swipe down to dismiss (only when not zoomed in)
  const swipeToDismiss = Gesture.Pan().onEnd((e) => {
    if (scale.value === 1 && Math.abs(e.translationY) > 120) {
      runOnJS(setVisible)(false);
    }
  });

  // Combine pinch + pan + double tap + swipe down
  const composed = Gesture.Simultaneous(pinch, pan, doubleTap, swipeToDismiss);

  // Apply animation styles
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { translateX: translateX.value },
      { translateY: translateY.value },
    ],
  }));

  const showImagePreview = (imageUrl: string) => {
    setUrl(imageUrl);
    setVisible(true);
    setLoading(true);

    // Reset transforms
    scale.value = 1;
    translateX.value = 0;
    translateY.value = 0;
  };

  const hideImagePreview = () => {
    setVisible(false);
  };

  return (
    <ImagePreviewContext.Provider value={{ showImagePreview }}>
      {children}

      <Modal visible={visible} transparent onRequestClose={hideImagePreview}>
        <GestureHandlerRootView style={styles.flex}>
          <View style={styles.container}>
            <GestureDetector gesture={composed}>
              <Animated.View style={styles.flex}>
                <AnimatedImage
                  source={{ uri: url }}
                  style={[styles.image, animatedStyle]}
                  resizeMode="contain"
                  onLoadStart={() => setLoading(true)}
                  onLoadEnd={() => setLoading(false)}
                />
                {/* {loading && (
                  <ActivityIndicator
                    size="large"
                    color="white"
                    style={styles.loader}
                  />
                )} */}
              </Animated.View>
            </GestureDetector>
          </View>
        </GestureHandlerRootView>
      </Modal>
    </ImagePreviewContext.Provider>
  );
}

export function withImagePreview<P extends object>(
  Component: React.ComponentType<P>
) {
  function Wrapper(props: P) {
    return (
      <ImagePreviewProvider>
        <Component {...props} />
      </ImagePreviewProvider>
    );
  }

  Wrapper.displayName = `withImagePreview(${
    Component.displayName || Component.name || "Component"
  })`;

  return Wrapper;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: "black" },
  image: { width: SCREEN_W, height: SCREEN_H },
  loader: { position: "absolute", alignSelf: "center" },
});
