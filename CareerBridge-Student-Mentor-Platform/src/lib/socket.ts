import { io, Socket } from "socket.io-client";

let socketInstance: Socket | null = null;

export function getSocket(): Socket {
  if (!socketInstance) {
    socketInstance = io("http://localhost:8081", {
      transports: ["websocket", "polling"],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000
    });

    socketInstance.on("connect", () => {
      console.log("[SOCKET.IO] Connected to backend:", socketInstance?.id);
    });

    socketInstance.on("disconnect", (reason) => {
      console.log("[SOCKET.IO] Disconnected:", reason);
    });
  }

  return socketInstance;
}
