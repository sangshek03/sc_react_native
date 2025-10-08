import { StyleSheet, View, TouchableOpacity, Animated } from "react-native";
import React, { useEffect, useContext, useRef, useState } from "react";
import { PanGestureHandler, State } from "react-native-gesture-handler";
import { AppIcon, AppText, AppView } from "./commonComponents";
import ChatAudio from "../assets/svg/chataudio.svg";
import Play from "../assets/svg/play.svg";
import { apptheme } from "../Theme/theme";
import { ThemeContext } from "../Theme/ThemeContext";
import { useAudioPlayer } from "./AudioPlayerProvider";
import useStore from "../../src/zustand/store";
const waveformData = [
  10, 25, 40, 25, 10, 25, 40, 25, 10, 25, 40, 25, 10, 25, 40, 25, 10, 10, 25,
  40, 25, 10,
];
const AudioMessage = (props: any) => {
  const {
    path,
    messageId,
    isDownloaded,
    onDownload,
    onLongPress,

    storedDuration,
  } = props;
  const barCount = waveformData.length;
  const barWidth = 4;
  const totalWidth = barCount * (barWidth + 2);
  const progress = useRef(new Animated.Value(0)).current;
  const theme = useContext(ThemeContext);
  const {
    currentId,
    isPlaying,
    play,
    isPaused,
    positions,
    durations,
    stop,
    seek,
  } = useAudioPlayer();
  const { isRecordingVoice } = useStore();
  const [time, setTime] = useState(0);
  const [isSeeking, setIsSeeking] = useState(false);
  const [seekPosition, setSeekPosition] = useState(0);
  const position = positions[messageId] || 0;
  const isThisPlaying = currentId === messageId;
  const duration =
    durations[messageId] || (storedDuration ? parseInt(storedDuration) : 1);
  const current = positions[messageId] || 0;

  useEffect(() => {
    if (!isSeeking) {
      progress.setValue(current / duration);
    }
  }, [current, duration, isSeeking]);

  useEffect(() => {
    if (!isSeeking) {
      const ratio = Math.min(position / duration, 1);
      Animated.timing(progress, {
        toValue: ratio,
        duration: 100, // quick smoothing
        useNativeDriver: false,
      }).start();
      setTime(position);
    }
  }, [position, duration, isSeeking]);

  // Reset waveform when audio is not playing or when positions are reset
  useEffect(() => {
    if (!isThisPlaying || current === 0) {
      progress.setValue(0);
      setTime(0);
    }
  }, [isThisPlaying, current, progress]);

  // Reset waveform when component mounts to ensure clean state
  useEffect(() => {
    if (!isThisPlaying) {
      progress.setValue(0);
      setTime(0);
    }
  }, []);

  // Force reset waveform when no audio is playing globally
  useEffect(() => {
    if (!isPlaying && !isPaused) {
      progress.setValue(0);
      setTime(0);
    }
  }, [isPlaying, isPaused, progress]);

  const formatTime = (milliseconds: any) => {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  const onGestureEvent = (event: any) => {
    if (!isThisPlaying || duration === 0) return;

    const { translationX } = event.nativeEvent;
    const seekRatio = Math.max(0, Math.min(1, translationX / totalWidth));
    const newPosition = seekRatio * duration;

    setSeekPosition(newPosition);
    progress.setValue(seekRatio);
    setTime(newPosition);
  };

  const onHandlerStateChange = (event: any) => {
    if (event.nativeEvent.state === State.BEGAN) {
      setIsSeeking(true);
    } else if (
      event.nativeEvent.state === State.END ||
      event.nativeEvent.state === State.CANCELLED
    ) {
      setIsSeeking(false);
      if (isThisPlaying && seekPosition > 0) {
        seek(messageId, seekPosition);
      }
    }
  };
  return (
    <AppView isRow style={{ alignItems: "center", marginHorizontal: 10 }}>
      <ChatAudio />
      <TouchableOpacity
        disabled={isRecordingVoice}
        onLongPress={onLongPress}
        style={{ padding: 10 }}
        onPress={() => {
          if (!isDownloaded) {
            onDownload();
          }
          play(messageId, path);
        }}
      >
        {isThisPlaying && !isPaused ? (
          <AppIcon
            source={require("../assets/png/pause.png")}
            iconstyle={{ width: 11.47, height: 14.34 }}
          />
        ) : (
          <Play />
        )}
      </TouchableOpacity>
      <PanGestureHandler
        onGestureEvent={onGestureEvent}
        onHandlerStateChange={onHandlerStateChange}
        enabled={isThisPlaying}
      >
        <View style={[styles.waveform, { width: totalWidth }]}>
          {waveformData.map((h, i) => (
            <View key={i} style={[styles.bar, { height: h, opacity: 0.5 }]} />
          ))}

          {/* Waveform Foreground (played part) */}
          <Animated.View
            style={[
              styles.progressOverlay,
              {
                width: progress.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, totalWidth],
                }),
              },
            ]}
          >
            <View style={[styles.waveform]}>
              {waveformData.map((h, i) => (
                <View key={i} style={[styles.bar, { height: h }]} />
              ))}
            </View>
          </Animated.View>
        </View>
      </PanGestureHandler>

      {/* Duration Display */}
      <AppText
        style={{
          ...apptheme.h12_600,
          marginLeft: 8,
          color: theme.color89,
        }}
      >
        {isThisPlaying
          ? formatTime(isSeeking ? seekPosition : time)
          : formatTime(duration)}
      </AppText>
    </AppView>
  );
};

export default AudioMessage;

const styles = StyleSheet.create({
  waveform: {
    flexDirection: "row",
    alignItems: "center",
    //justifyContent: "space-evenly",
    flex: 1,
    height: 50, // max waveform height
    overflow: "hidden",
  },
  bar: {
    width: 2,
    marginHorizontal: 2,
    //borderRadius: 2,
    backgroundColor: "#A39AB1",
  },
  progressOverlay: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: "row",
    overflow: "hidden",
    alignSelf: "center",
    alignItems: "center",
  },
});
