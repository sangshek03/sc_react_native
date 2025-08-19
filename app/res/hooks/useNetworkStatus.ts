// hooks/useNetworkStatus.js
import { useState, useEffect } from "react";
import NetInfo, { NetInfoState } from "@react-native-community/netinfo";

export default function useNetworkStatus() {
  const [isConnected, setIsConnected] = useState<boolean>(true);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
      setIsConnected(!!(state.isConnected && state.isInternetReachable));
    });

    return () => unsubscribe();
  }, []);

  return isConnected;
}
