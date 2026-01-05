import React, { useEffect, useState } from "react";
import { View, Text } from "react-native";
import { AppText } from "./commonComponents";

export default function CountdownTimer({ onTimeLeftChange, startTimer }: any) {
  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    const currentTime = Math.floor(Date.now() / 1000); // current timestamp in seconds
    const initialTimeLeft = 300;

    if (initialTimeLeft > 0) {
      setTimeLeft(initialTimeLeft);
      if (onTimeLeftChange) onTimeLeftChange(initialTimeLeft);
    } else {
      setTimeLeft(0);
      if (onTimeLeftChange) onTimeLeftChange(0);
    }

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        const next = prev <= 1 ? 0 : prev - 1;
        if (onTimeLeftChange) onTimeLeftChange(next);
        if (next === 0) {
          clearInterval(interval);
        }
        return next;
      });
    }, 1000);

    return () => clearInterval(interval); // cleanup
  }, [startTimer]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
  };

  return (
    <View style={{ alignItems: "center", marginTop: 20 }}>
      <AppText style={{}}>
        {timeLeft > 0 ? `${formatTime(timeLeft)}` : ""}
      </AppText>
    </View>
  );
}
