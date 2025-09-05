import { StyleSheet, View, TouchableOpacity, Animated } from "react-native";
import React, { useEffect, useContext, useRef, useState } from "react";
import { AppIcon, AppText, AppView } from "./commonComponents";
import ChatAudio from "../assets/svg/chataudio.svg";
import Play from "../assets/svg/play.svg";
import AudioRecorderPlayer from "react-native-audio-recorder-player";
import {
  pausePlayback,
  resumePlayback,
  startPlayback,
  stopPlayback,
} from "../../src/utils/audioUtils";
import { Logger } from "../Helper";
import { apptheme } from "../Theme/theme";
import { ThemeContext } from "../Theme/ThemeContext";
import { useAudioPlayer } from "./AudioPlayerProvider";
const waveformData = [
  10, 25, 40, 25, 10, 25, 40, 25, 10, 25, 40, 25, 10, 25, 40, 25, 10, 10, 25,
  40, 25, 10,
];
const audioPositions = new Map();
const AudioMessage = (props: any) => {
  const {
    path,
    messageId,
    currentPlayingId,
    setCurrentPlayingId,

    setPositions,
  } = props;
  const barCount = waveformData.length;
  const barWidth = 4;
  const totalWidth = barCount * (barWidth + 2);
  //const [isPlaying, setIsPlaying] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const [lastPosition, setLastPosition] = useState(0);
  //const [isPaused, setIsPaused] = useState(false);
  const [playTime, setPlayTime] = useState(0);
  const theme = useContext(ThemeContext);
  //const [position, setPosition] = useState(positions[messageId] || 0);
  //const [duration, setDuration] = useState(0);
  const { currentId, isPlaying, play, isPaused, pause, positions, durations } =
    useAudioPlayer();

  const isActive = currentId === messageId;
  const playingThis = isActive && isPlaying;
  const [time, setTime] = useState(0);
  const position = positions[messageId] || 0;
  const isThisPlaying = currentId === messageId;
  const showPause = isThisPlaying && !isPaused;

  const duration = durations[messageId] || 1;
  const current = positions[messageId] || 0;

  useEffect(() => {
    progress.setValue(current / duration);
  }, [current, duration]);

  useEffect(() => {
    const ratio = Math.min(position / duration, 1);
    Animated.timing(progress, {
      toValue: ratio,
      duration: 100, // quick smoothing
      useNativeDriver: false,
    }).start();
    setTime(position);
  }, [position, duration]);

  // const _startPlayer = async () => {
  //   try {
  //     if (currentPlayingId && currentPlayingId !== messageId) {
  //       await stopPlayback();
  //     }

  //     setIsPlaying(true);
  //     const lastPos = positions[messageId] || 0;

  //     setCurrentPlayingId(messageId);
  //     if (lastPos > 0) {
  //       await AudioRecorderPlayer.seekToPlayer(lastPos);
  //     }
  //     startPlayback(path, (pos: any, dur: any) => {
  //       const current = pos;
  //       const duration = dur;
  //       if (duration > 0) {
  //         setPosition(current);
  //         setDuration(duration);
  //         const ratio = current / duration;

  //         progress.setValue(ratio);
  //         setPlayTime(current);
  //         setLastPosition(current);
  //       }

  //       // Stop when finished
  //       if (current >= duration) {
  //         setPositions((prev: any) => ({
  //           ...prev,
  //           [messageId]: 0, // reset position when finished
  //         }));
  //         _stopPlayer(true);
  //       }
  //     });
  //   } catch (error) {
  //     console.log("error", error);
  //   }
  // };

  // const _pausePlayer = () => {
  //   try {
  //     setPositions((prev: any) => ({
  //       ...prev,
  //       [messageId]: position,
  //     }));
  //     setIsPlaying(false);
  //     setIsPaused(true);
  //     pausePlayback();
  //   } catch (error) {
  //     console.log("error", error);
  //   }
  // };

  // const _resumePlayer = () => {
  //   try {
  //     setIsPlaying(true);
  //     setIsPaused(false);
  //     resumePlayback();
  //   } catch (error) {
  //     console.log("error", error);
  //   }
  // };

  const formatTime = (milliseconds: any) => {
    const totalSeconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };
  return (
    <AppView isRow style={{ alignItems: "center", marginHorizontal: 10 }}>
      <ChatAudio />
      <TouchableOpacity
        style={{ padding: 10 }}
        onPress={() => {
          if (isThisPlaying && !isPaused) {
            pause(messageId);
          } else {
            play(messageId, path);
          }
        }}
        // onPress={() =>
        //   currentPlayingId === messageId && isPaused
        //     ? _resumePlayer()
        //     : currentPlayingId === messageId && isPlaying
        //     ? _pausePlayer()
        //     : _startPlayer()
        // }
      >
        {isThisPlaying ? (
          <AppIcon
            source={require("../assets/png/pause.png")}
            iconstyle={{ width: 11.47, height: 14.34 }}
          />
        ) : (
          <Play />
        )}
      </TouchableOpacity>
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
      <AppText
        style={{
          ...apptheme.h12_600,
          position: "absolute",
          bottom: 0,
          alignSelf: "center",
          top: 35,
          left: 35,
          color: theme.color89,
        }}
      >
        {formatTime(time)}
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
