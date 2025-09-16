import AsyncStorage from "@react-native-async-storage/async-storage";

/** Keys used in AsyncStorage */
const LOGIN_TS_KEY = "loginTimeStamp"; // absolute expiry (Unix seconds)
const GAP_KEY = "loginGap"; // original server-granted window in seconds

/**
 * Save the absolute expiry (server-supplied Unix seconds) and
 * store the initial gap if we haven't saved it yet.
 */
export async function saveLoginTimestamp(serverExpiry: number) {
  await AsyncStorage.setItem(LOGIN_TS_KEY, String(serverExpiry));

  // If no gap saved yet, calculate and store it
  const now = Math.floor(Date.now() / 1000);
  const existingGap = await AsyncStorage.getItem(GAP_KEY);
  if (!existingGap) {
    const gap = serverExpiry - now;
    if (gap > 0) await AsyncStorage.setItem(GAP_KEY, String(gap));
  }
}

/** Get the stored absolute expiry (Unix seconds) */
export async function getLoginTimestamp(): Promise<number | null> {
  const ts = await AsyncStorage.getItem(LOGIN_TS_KEY);
  return ts ? Number(ts) : null;
}

/** Returns true if the current time is past the saved expiry */
export async function isSessionExpired(): Promise<boolean> {
  const expiry = await getLoginTimestamp();
  if (!expiry) return true;
  const now = Math.floor(Date.now() / 1000);
  return now > expiry;
}

/**
 * Extend the session locally by the original server gap.
 * Call this on user activity if you want a sliding window.
 */
export async function extendSession() {
  const [expiryStr, gapStr] = await Promise.all([
    AsyncStorage.getItem(LOGIN_TS_KEY),
    AsyncStorage.getItem(GAP_KEY),
  ]);
  if (!expiryStr || !gapStr) return;

  const newExpiry = Number(expiryStr) + Number(gapStr);
  await AsyncStorage.setItem(LOGIN_TS_KEY, String(newExpiry));
}

/**
 * Refresh the session from the server and update the stored expiry.
 * Expects your API to return an object with a new `loginTimeStamp`
 * in Unix seconds.
 */
export async function refreshSession(api: any) {
  const res = await api.refreshSession();
  if (res?.loginTimeStamp) {
    await saveLoginTimestamp(res.loginTimeStamp);
  }
}

/** Clear all stored session info (use on logout) */
export async function clearSession() {
  await AsyncStorage.multiRemove([LOGIN_TS_KEY, GAP_KEY]);
}
