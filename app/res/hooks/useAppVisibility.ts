import { useEffect, useRef, useState, useCallback } from "react";
import { AppState, AppStateStatus } from "react-native";

export interface UseAppVisibilityOptions {
  /** Fires on *every* state change */
  onAppStateChange?: (state: AppStateStatus) => void;
  /** Fires when leaving foreground. `since` = ms spent in foreground */
  onBackground?: (state: AppStateStatus, since: number) => void;
  /** Fires when returning to foreground. `since` = ms spent in background */
  onForeground?: (state: AppStateStatus, since: number) => void;
  /** Collect foreground/background durations (default: true) */
  trackDurations?: boolean;
}

export interface AppVisibilityState {
  appState: AppStateStatus;
  isBackground: boolean;
  isForeground: boolean;
  lastBackgroundAt?: number;
  lastForegroundAt?: number;
  backgroundDuration?: number;
  foregroundDuration?: number;
}

export const useAppVisibility = ({
  onAppStateChange,
  onBackground,
  onForeground,
  trackDurations = true,
}: UseAppVisibilityOptions = {}): AppVisibilityState => {
  const [state, setState] = useState<AppVisibilityState>(() => {
    const init = AppState.currentState;
    const now = Date.now();
    return {
      appState: init,
      isBackground: init !== "active",
      isForeground: init === "active",
      lastBackgroundAt: init !== "active" ? now : undefined,
      lastForegroundAt: init === "active" ? now : undefined,
    };
  });

  const appStateRef = useRef<AppStateStatus>(state.appState);

  const handleChange = useCallback(
    (next: AppStateStatus) => {
      if (appStateRef.current === next) return;
      const now = Date.now();
      const wasForeground = appStateRef.current === "active";
      const willBeForeground = next === "active";

      const backgroundDuration =
        wasForeground && trackDurations && state.lastForegroundAt
          ? now - state.lastForegroundAt
          : undefined;
      const foregroundDuration =
        !wasForeground &&
        willBeForeground &&
        trackDurations &&
        state.lastBackgroundAt
          ? now - state.lastBackgroundAt
          : undefined;

      setState((prev) => ({
        ...prev,
        appState: next,
        isBackground: !willBeForeground,
        isForeground: willBeForeground,
        lastBackgroundAt: wasForeground ? now : prev.lastBackgroundAt,
        lastForegroundAt: willBeForeground ? now : prev.lastForegroundAt,
        backgroundDuration,
        foregroundDuration,
      }));

      onAppStateChange?.(next);
      if (wasForeground && !willBeForeground)
        onBackground?.(next, backgroundDuration ?? 0);
      if (!wasForeground && willBeForeground)
        onForeground?.(next, foregroundDuration ?? 0);

      appStateRef.current = next;
    },
    [
      onAppStateChange,
      onBackground,
      onForeground,
      trackDurations,
      state.lastForegroundAt,
      state.lastBackgroundAt,
    ]
  );

  useEffect(() => {
    const sub = AppState.addEventListener("change", handleChange);
    return () => sub.remove();
  }, [handleChange]);

  return state;
};
