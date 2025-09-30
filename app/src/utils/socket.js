// socket.js
import { io } from "socket.io-client";
import { Logger } from "../../res/Helper";
import NetworkManager from "../../res/Network/NetworkManager";
const customParser = require("socket.io-msgpack-parser");
//import { encode, decode } from "@msgpack/msgpack";

let socket = null;

export const initSocket = async (
  url,

  options = {
    auth: {
      token: NetworkManager.networkManagerInstance.token, // JWT token from login
    },
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
    timeout: 20000,
    transports: ["websocket"],
    randomizationFactor: 0.5,
    parser: customParser,
    forceNew: true,
  }
) => {
  Logger.log("Socket url", url);

  socket = io(url, options);
  Logger.log("Socket initialized", socket.id);

  return socket;
};

export const getSocket = () => {
  if (!socket) {
    Logger.log("Socket not initialized. Call initSocket() first.");
    //throw new Error("Socket not initialized. Call initSocket() first.");
  }
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    if (socket.io?.engine) {
      socket.io.engine.close();
    }
    Logger.log("Socket disconnected");
    socket = null;
  }
};
