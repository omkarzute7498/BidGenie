import { createContext, useContext, useEffect, useMemo } from "react";
import { io } from "socket.io-client";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const socket = useMemo(() => io(window.BACKEND_URL), []);

  useEffect(() => {
    const userId = localStorage.getItem("userId");

    const onConnect = () => {
      const uid = localStorage.getItem("userId");
      if (uid) socket.emit("registerUser", uid);
    };

    if (socket.connected && userId) {
      socket.emit("registerUser", userId);
    }

    socket.on("connect", onConnect);

    return () => {
      socket.off("connect", onConnect);
      socket.disconnect();
    };
  }, [socket]);

  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
