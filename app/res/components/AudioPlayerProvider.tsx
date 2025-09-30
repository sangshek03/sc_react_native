// AudioPlayerProvider.tsx
import React, {
  createContext,
  useState,
  useRef,
  useCallback,
  useContext,
} from "react";
import AudioRecorderPlayer from "react-native-nitro-sound";
import { Logger } from "../Helper";

type AudioPlayerContextType = {
  currentId: string | null;
  isPlaying: boolean;
  positions: { [id: string]: number };
  durations: { [id: string]: number };
  play: (id: string, path: string) => Promise<void>;
  pause: (id: string) => Promise<void>;
  stop: (reset?: boolean) => Promise<void>;
  seek: (id: string, position: number) => Promise<void>;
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

  const bindListener = useCallback((id: string) => {
    try {
      AudioRecorderPlayer.removePlayBackListener();
    } catch {}

    AudioRecorderPlayer.addPlayBackListener((e) => {
      if (!e) return;

      setDurations((prev) => ({ ...prev, [id]: e.duration }));
      setPositions((prev) => ({ ...prev, [id]: e.currentPosition }));

      // Auto stop when audio finishes
      if (e.currentPosition >= e.duration && e.duration > 0) {
        (async () => {
          try {
            await AudioRecorderPlayer.stopPlayer();
          } catch {}
          AudioRecorderPlayer.removePlayBackListener();
          setIsPlaying(false);
          setCurrentId(null);
          setPositions((prev) => ({ ...prev, [id]: 0 }));
        })();
      }
    });
  }, []);

  const play = useCallback(
    async (id: string, path: string) => {
      Logger.log("Playing audio:", id, "Current:", currentId, "Path:", path);
      if (isLocked) return;
      setIsLocked(true);

      try {
        // If switching to a different audio, stop current one
        if (currentId && currentId !== id) {
          await AudioRecorderPlayer.stopPlayer();
          AudioRecorderPlayer.removePlayBackListener();
          setIsPlaying(false);
          setIsPaused(false);
        }

        // If resuming the same paused audio
        if (currentId === id && isPaused) {
          await AudioRecorderPlayer.resumePlayer();
          setIsPaused(false);
          setIsPlaying(true);
          bindListener(id);
          setIsLocked(false);
          return;
        }

        // If clicking the same audio that's already playing, pause it
        if (currentId === id && isPlaying && !isPaused) {
          await AudioRecorderPlayer.pausePlayer();
          setIsPaused(true);
          setIsLocked(false);
          return;
        }

        // Start playing new audio or resume from saved position
        setCurrentId(id);
        setIsPaused(false);
        setIsPlaying(true);

        await AudioRecorderPlayer.startPlayer(path);

        // Seek to saved position if exists
        if (positions[id] && positions[id] > 0) {
          await AudioRecorderPlayer.seekToPlayer(positions[id]);
        }

        bindListener(id);
      } catch (err) {
        console.error("play error", err);
        setIsPlaying(false);
        setIsPaused(false);
        setCurrentId(null);
      } finally {
        setTimeout(() => setIsLocked(false), 200);
      }
    },
    [currentId, isPlaying, isPaused, positions, bindListener, isLocked]
  );

  const pause = useCallback(
    async (id: string) => {
      if (currentId !== id) return;

      try {
        await AudioRecorderPlayer.pausePlayer();
        setIsPaused(true);
      } catch (err) {
        console.log("pause error", err);
      }
    },
    [currentId]
  );

  const stop = useCallback(
    async (reset = false) => {
      try {
        await AudioRecorderPlayer.stopPlayer();
      } catch {}
      try {
        AudioRecorderPlayer.removePlayBackListener();
      } catch {}

      if (currentId && reset) {
        setPositions((prev) => ({ ...prev, [currentId]: 0 }));
      }

      setIsPaused(false);
      setIsPlaying(false);
      setCurrentId(null);
    },
    [currentId]
  );

  const seek = useCallback(
    async (id: string, position: number) => {
      if (currentId !== id) return;

      try {
        await AudioRecorderPlayer.seekToPlayer(position);
        setPositions((prev) => ({ ...prev, [id]: position }));
      } catch (err) {
        console.log("seek error", err);
      }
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
        seek,
      }}
    >
      {children}
    </AudioPlayerContext.Provider>
  );
};
