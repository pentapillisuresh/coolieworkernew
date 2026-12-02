import { socketService } from "@/services/websocket/socket";
import {
  useCallback,
  useEffect,
  useState,
} from "react";

export const useWorkerJob = (bookingId?: number) => {
  const [jobStatus, setJobStatus] = useState<string | null>(null);

  const [isConnected, setIsConnected] = useState(
    socketService.isConnected()
  );

  useEffect(() => {
    if (!bookingId) return;

    let mounted = true;

    const socket = socketService.getSocket();

    const updateConnection = () => {
      if (mounted) {
        setIsConnected(socketService.isConnected());
      }
    };

    const unsubscribeStatus = socketService.on(
      "job-status-update",
      (data) => {
        if (
          Number(data.bookingId) !== Number(bookingId)
        ) {
          return;
        }

        if (mounted && data.jobStatus) {
          setJobStatus(data.jobStatus);
        }
      }
    );

    socket?.on("connect", updateConnection);
    socket?.on("disconnect", updateConnection);

    updateConnection();

    socketService
      .joinBooking(Number(bookingId))
      .catch((error) => {
        console.warn("Failed to join booking room:", error);
      });

    return () => {
      mounted = false;

      unsubscribeStatus();

      socket?.off("connect", updateConnection);
      socket?.off("disconnect", updateConnection);

      socketService.leaveBooking(Number(bookingId));
    };
  }, [bookingId]);

  const updateJobStatus = useCallback(
    async (status: string, otp?: string) => {
      if (!bookingId || !socketService.isConnected()) {
        console.warn("Socket disconnected. Cannot update job status.");
        return false;
      }
console.log("status::",status)
console.log("bookingId::",bookingId)
      try {
        return await socketService.emit(
          "job-status-change",
          {
            bookingId: Number(bookingId),
            status,
            ...(otp ? { otp } : {}),
          }
        );
      } catch (error) {
        console.error("Job status update failed:", error);
        throw error;
      }
    },
    [bookingId]
  );

  return {
    jobStatus,
    isConnected,
    updateJobStatus,
  };
};