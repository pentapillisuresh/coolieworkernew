
import { socketService } from "@/services/websocket/socket";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";


interface SocketContextType {
  isConnected: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
}

const SocketContext = createContext<SocketContextType>({
  isConnected: false,
  connect: async () => {},
  disconnect: () => {},
});

export const SocketProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const unsubscribe =
      socketService.onConnectionChange(setIsConnected);

    socketService.connect().catch((error) => {
      console.warn("Socket connection error:", error);
    });

    return unsubscribe;
  }, []);

  return (
    <SocketContext.Provider
      value={{
        isConnected,
        connect: () => socketService.connect(),
        disconnect: () => socketService.disconnect(),
      }}
    >
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
