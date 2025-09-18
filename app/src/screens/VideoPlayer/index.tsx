// Load the module

import { useRef } from "react";
import { StatusBar, StyleSheet, View } from "react-native";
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
  const videoRef = useRef(null);

  return (
    <View style={styles.container}>
      <Video
        source={{ uri: background }}
        style={styles.video}
        fullscreen={fullscreen}
        paused={paused}
        onFullscreenPlayerDidDismiss={onFullscreenPlayerDidDismiss}
        resizeMode="cover"
        controls={controls} // Adds play, pause, and other controls
      />
    </View>
  );
};

export default VideoPlayer;

// Later on in your styles..
const styles = StyleSheet.create({
  backgroundVideo: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    right: 0,
  },
  container: {
    padding: 5,
    // overflow: "hidden",
    // width: 174,
    // height: 136,
    maxWidth: "70%", // take up to ~70 % of the chat screen width
    maxHeight: 300,
    borderWidth: 1,
    borderColor: "#E9E4F3",
    borderRadius: 1,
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
