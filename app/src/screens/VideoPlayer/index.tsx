// Load the module

import { useRef, useEffect } from "react";
import { StatusBar, StyleSheet, View, BackHandler } from "react-native";
import Video, { VideoRef } from "react-native-video";
import { AppSafeArea } from "../../../res/components/commonComponents";
import BackIcon from "../../../res/components/assets/svg/circleback.svg";

export const VideoPlayer = ({
  route,
  navigation,
  controls,
  paused,
  background,
  fullscreen,
  onFullscreenPlayerDidDismiss,
}: any) => {
  const videoRef = useRef<VideoRef>(null);

  useEffect(() => {
    const handleBackPress = () => {
      if (fullscreen) {
        // Stop the video when back button is pressed in fullscreen
        if (videoRef.current) {
          videoRef.current.seek(0);
        }
        onFullscreenPlayerDidDismiss?.();
        return true; // Prevent default back behavior
      }
      return false; // Let default back behavior handle it
    };

    const backHandler = BackHandler.addEventListener(
      "hardwareBackPress",
      handleBackPress
    );

    return () => {
      backHandler.remove();
    };
  }, [fullscreen, onFullscreenPlayerDidDismiss]);

  // Cleanup effect to stop video when component unmounts
  useEffect(() => {
    return () => {
      if (videoRef.current) {
        videoRef.current.seek(0);
      }
    };
  }, []);

  return (
    <View style={styles.container}>
      <Video
        ref={videoRef}
        source={{ uri: background }}
        style={styles.video}
        fullscreen={fullscreen}
        paused={paused}
        onFullscreenPlayerDidDismiss={() => {
          // Stop the video when fullscreen is dismissed
          if (videoRef.current) {
            videoRef.current.seek(0);
          }
          onFullscreenPlayerDidDismiss?.();
        }}
        resizeMode="cover"
        controls={controls} // Adds play, pause, and other controls
      />
    </View>
  );
};

export default VideoPlayer;

// Later on in your styles..
const styles = StyleSheet.create({
  container: {
    //padding: 5,
    // overflow: "hidden",
    // width: 174,
    // height: 136,
    maxWidth: "100%", // take up to ~70 % of the chat screen width
    maxHeight: 300,
    //borderWidth: 1,
    //borderColor: "#E9E4F3",
    borderRadius: 10,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  video: {
    // width: 250,
    // height: 150,
    width: "100%",
    //height: "100%",
    // fill the container’s width
    aspectRatio: 0.8,
    borderRadius: 1,
  },
});
