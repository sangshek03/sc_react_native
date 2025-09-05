import AudioRecorderPlayer from "react-native-audio-recorder-player";
import { requestAudioPermission } from "./permissionHandler";
import { Logger } from "../../res/Helper";

export async function startRecording(onProgress?: (pos: number) => void) {
  const hasPermission = await requestAudioPermission();
  if (!hasPermission) return;
  const result = await AudioRecorderPlayer.startRecorder();
  AudioRecorderPlayer.addRecordBackListener((e) => {
    onProgress?.(e.currentPosition);
  });
  return result;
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

export async function stopPlayback() {
  const result = await AudioRecorderPlayer.stopPlayer();
  Logger.log("stopPlayback", result);
  AudioRecorderPlayer.removePlayBackListener();
}
