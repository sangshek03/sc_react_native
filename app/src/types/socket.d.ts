import { Socket } from "socket.io-client";

declare module "socket.io-client" {
  interface Socket {
    on(event: string, callback: (...args: any[]) => void): void;
    emit(event: string, ...args: any[]): void;
    connect(): void;
    disconnect(): void;
  }
}

declare const initSocket: (url: string, options?: any) => Socket;
declare const getSocket: () => Socket | null;
