import AudioRecorderPlayer from "react-native-nitro-sound";
import { requestAudioPermission } from "./permissionHandler";
import { Logger } from "../../res/Helper";

export async function startRecording(onProgress?: (pos: number) => void) {
  try {
    Logger.log("Starting audio recorder...");
    const result = await AudioRecorderPlayer.startRecorder();
    Logger.log("Audio recorder started, result:", result);
    
    if (!result) {
      throw new Error("Audio recorder failed to start - no path returned");
    }
    
    AudioRecorderPlayer.addRecordBackListener((e) => {
      onProgress?.(e.currentPosition);
    });
    
    return result;
  } catch (error) {
    Logger.log("Error in startRecording:", error);
    throw error;
  }
}

export async function stopRecording() {
  const result = await AudioRecorderPlayer.stopRecorder();
  AudioRecorderPlayer.removeRecordBackListener();
  return result;
}

export async function startPlayback(
  uri: string,
  onProgress?: (pos: number, dur: number) => void
) {
  await AudioRecorderPlayer.startPlayer(uri);
  AudioRecorderPlayer.addPlayBackListener((e) => {
    onProgress?.(e.currentPosition, e.duration);
    if (e.currentPosition >= e.duration) {
      AudioRecorderPlayer.stopPlayer();
      AudioRecorderPlayer.removePlayBackListener();
    }
  });
}

export async function pausePlayback() {
  const result = await AudioRecorderPlayer.pausePlayer();
  Logger.log("pausePlayback", result);
}

export async function resumePlayback() {
  const result = await AudioRecorderPlayer.resumePlayer();
  Logger.log("resumePlayback", result);
}

export async function stopPlayback(reset = false) {
  const result = await AudioRecorderPlayer.stopPlayer();
  Logger.log("stopPlayback", result);
  AudioRecorderPlayer.removePlayBackListener();

  // If reset is true, we need to reset the audio player state
  // This will be handled by the AudioPlayerProvider's stop function
  return { result, reset };
}
