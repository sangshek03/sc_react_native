// AudioPlayerProvider.tsx
import React, {
  createContext,
  useState,
  useRef,
  useCallback,
  useContext,
} from "react";
import AudioRecorderPlayer from "react-native-audio-recorder-player";
import { Logger } from "../Helper";

type AudioPlayerContextType = {
  currentId: string | null;
  isPlaying: boolean;
  positions: { [id: string]: number };
  durations: { [id: string]: number };
  play: (id: string, path: string) => Promise<void>;
  pause: (id: string) => Promise<void>;
  stop: (reset?: boolean) => Promise<void>;
  isPaused: boolean;
};

const AudioPlayerContext = createContext<AudioPlayerContextType | null>(null);

export const useAudioPlayer = () => {
  const ctx = useContext(AudioPlayerContext);
  if (!ctx) throw new Error("useAudioPlayer must be used inside provider");
  return ctx;
};

export const AudioPlayerProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [positions, setPositions] = useState<{ [id: string]: number }>({});
  const [durations, setDurations] = useState<{ [id: string]: number }>({});
  const [isLocked, setIsLocked] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  // const bindListener = useCallback((id: string) => {
  //   try {
  //     AudioRecorderPlayer.removePlayBackListener();
  //   } catch {}
  //   AudioRecorderPlayer.addPlayBackListener((e) => {
  //     if (!e) return;
  //     if (e.duration > 0) {
  //       setDurations((prev) => ({ ...prev, [id]: e.duration }));
  //       setPositions((prev) => ({ ...prev, [id]: e.currentPosition }));
  //     }
  //     if (e.currentPosition >= e.duration) {
  //       (async () => {
  //         try {
  //           await AudioRecorderPlayer.stopPlayer();
  //         } catch {}
  //         AudioRecorderPlayer.removePlayBackListener();
  //         setIsPlaying(false);
  //         setCurrentId(null);
  //         setPositions((prev) => ({ ...prev, [id]: 0 }));
  //       })();
  //     }
  //     return;
  //   });
  // }, []);

  const bindListener = useCallback((id: string) => {
    AudioRecorderPlayer.addPlayBackListener((e) => {
      setDurations((prev) => ({ ...prev, [id]: e.duration }));
      setPositions((prev) => ({ ...prev, [id]: e.currentPosition }));

      if (e.currentPosition >= e.duration) {
        stop(); // auto stop on finish
      }
    });
  }, []);

  const play = useCallback(
    async (id: string, path: string) => {
      Logger.log("currentId", currentId);
      if (isLocked) return;
      setIsLocked(true);
      try {
        // If switching audios
        if (currentId && currentId !== id) {
          await AudioRecorderPlayer.stopPlayer();
          AudioRecorderPlayer.removePlayBackListener();
          // setPositions((prev) => ({ ...prev, [currentId]: 0 }));
          // setIsPlaying(false);
          // setCurrentId(null);
        }

        // Resume same audio
        // if (currentId === id && !isPlaying) {
        //   await AudioRecorderPlayer.resumePlayer();
        //   bindListener(id);
        //   setIsPlaying(true);
        //   return;
        // }
        if (currentId === id && isPaused) {
          await AudioRecorderPlayer.resumePlayer();
          setIsPaused(false);
          bindListener(id);
          setIsLocked(false);
          return;
        }
        if (currentId === id && positions[id] > 0) {
          await AudioRecorderPlayer.resumePlayer();
          bindListener(id);
          setIsLocked(false);
          return;
        }

        // Start fresh
        setCurrentId(id);
        setIsPaused(false);
        await AudioRecorderPlayer.startPlayer(path);
        if (positions[id]) {
          await AudioRecorderPlayer.seekToPlayer(positions[id]);
        }
        bindListener(id);
        setIsPlaying(true);
      } catch (err) {
        console.error("play error", err);
        setIsPlaying(false);
        setCurrentId(null);
      } finally {
        setTimeout(() => setIsLocked(false), 200);
      }
    },
    [currentId, isPlaying, isPaused, bindListener, isLocked]
  );

  const pause = useCallback(async (id: string) => {
    try {
      await AudioRecorderPlayer.pausePlayer();
    } catch (err) {
      console.log("pause error", err);
    }
    setIsPaused(true);
    //setIsPlaying(false);
  }, []);

  const stop = useCallback(
    async (reset = false) => {
      try {
        await AudioRecorderPlayer.stopPlayer();
      } catch {}
      try {
        AudioRecorderPlayer.removePlayBackListener();
      } catch {}
      // if (currentId && reset) {
      //   setPositions((prev) => ({ ...prev, [currentId]: 0 }));
      // }
      setIsPaused(false);
      setIsPlaying(false);
      setCurrentId(null);
    },
    [currentId]
  );

  return (
    <AudioPlayerContext.Provider
      value={{
        currentId,
        isPlaying,
        isPaused,
        positions,
        durations,
        play,
        pause,
        stop,
      }}
    >
      {children}
    </AudioPlayerContext.Provider>
  );
};
