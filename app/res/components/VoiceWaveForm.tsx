import React, { useEffect } from "react";
import { View, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  Easing,
} from "react-native-reanimated";

const BAR_COUNT = 20;

export default function VoiceWaveform({ active }: { active: boolean }) {
  return (
    <View style={styles.container}>
      {Array.from({ length: BAR_COUNT }).map((_, i) => (
        <Bar key={i} index={i} active={active} />
      ))}
    </View>
  );
}

function Bar({ index, active }: { index: number; active: boolean }) {
  const height = useSharedValue(10);

  useEffect(() => {
    if (active) {
      height.value = withRepeat(
        withSequence(
          withTiming(Math.random() * 40 + 10, {
            duration: 300,
            easing: Easing.linear,
          }),
          withTiming(Math.random() * 40 + 10, {
            duration: 300,
            easing: Easing.linear,
          })
        ),
        -1,
        true
      );
    } else {
      height.value = withTiming(10, { duration: 300 });
    }
  }, [active]);

  const style = useAnimatedStyle(() => ({
    height: height.value,
  }));

  return <Animated.View style={[styles.bar, style]} />;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-end",
    flex: 1,
    marginHorizontal: 10,
  },
  bar: {
    width: 3,
    borderRadius: 2,
    backgroundColor: "#5E35B1",
    marginHorizontal: 1,
  },
});
