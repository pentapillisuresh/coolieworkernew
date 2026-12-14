
import AsyncStorage from "@react-native-async-storage/async-storage";
import { io, Socket } from "socket.io-client";

// --------------------------------------------------
// SOCKET CONFIGURATION
// --------------------------------------------------

const SOCKET_URL =
  process.env.EXPO_PUBLIC_SOCKET_URL ||
  "https://api.coolieglobal.com";

const SOCKET_OPTIONS = {
  transports: ["websocket", "polling"] as ("websocket" | "polling")[],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 1000,
  reconnectionDelayMax: 8000,
  timeout: 20000,
  autoConnect: false,
};

// --------------------------------------------------
// TYPES
// --------------------------------------------------

export type JobStatus =
  | "assigned"
  | "accepted"
  | "on-the-way"
  | "arrived"
  | "in-progress"
  | "completed";

export interface WorkerLocation {
  bookingId: number;
  workerId: number;
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
  timestamp: string;
}

export interface updateUserLocation {
  bookingId: number;
  latitude: number;
  longitude: number;
}

export interface workerLocationUpdate {
  bookingId: number;
  latitude: number;
  longitude: number;
  speed?: number;
  heading?: number;
}

export interface UserLocation {
  bookingId: number;
  latitude: number;
  longitude: number;
  timestamp: string;
}

export interface jobStatusChange {
  bookingId: number;
  status: string;
  otp: string;
}

export interface JobStatusUpdate {
  bookingId: number;
  jobStatus: JobStatus;
  bookingStatus: string;
  message: string;
  timestamp?: string;
}

export interface NewJobAssigned {
  bookingId: number;
  jobData: any;
  message: string;
}

export interface SocketEvents {
  "joined-booking": {
    bookingId: number;
    success: boolean;
  };

  "join-error": {
    bookingId: number;
    error: string;
    message?: string;
  };

  "worker-location": WorkerLocation;

  "update-user-location": updateUserLocation;

  "worker-location-update": workerLocationUpdate;

  "user-location": UserLocation;

  "job-status-change": jobStatusChange;

  "job-status-update": JobStatusUpdate;

  "new-job-assigned": NewJobAssigned;

  "job-status-updated": {
    bookingId: number;
    status: string;
    message: string;
  };

  "train-update": {
    bookingId: number;
    trainStatus?: string;
    coachNumber?: string;
    estimatedArrival?: string;
  };

  "update-train": {
    bookingId: number;
    data: {
      trainStatus?: string;
      coachNumber?: string;
      estimatedArrival?: string;
    }
  };

  "chat-message": {
    bookingId: number;
    message: string;
    senderId: number;
    senderType: string;
    timestamp: string;
  };

  "error": {
    message: string;
  };
}

type SocketListener<T> = (data: T) => void;

type ConnectionListener = (connected: boolean) => void;

// --------------------------------------------------
// SOCKET SERVICE
// --------------------------------------------------

class SocketService {
  private socket: Socket | null = null;

  private connecting: Promise<void> | null = null;

  private listeners = new Map<
    string,
    Set<SocketListener<any>>
  >();

  private connectionListeners = new Set<ConnectionListener>();

  // Booking rooms that should survive reconnects.
  private desiredRooms = new Set<number>();

  private joinedRooms = new Set<number>();

  private generation = 0;

  private authToken: string | null = null;

  // ------------------------------------------------
  // CONNECTION
  // ------------------------------------------------

  async connect(): Promise<void> {
    if (this.socket?.connected) {
      return;
    }

    if (this.connecting) {
      return this.connecting;
    }

    const generation = this.generation;

    const promise = this.createConnection(generation);

    this.connecting = promise;

    try {
      await promise;
    } finally {
      if (generation === this.generation) {
        this.connecting = null;
      }
    }
  }

  private async createConnection(
    generation: number
  ): Promise<void> {
    try {
      const token = await AsyncStorage.getItem('authToken');

      if (generation !== this.generation) {
        return;
      }

      if (!token) {
        throw new Error("Authentication token not found");
      }

      this.authToken = token;

      const socket = io(SOCKET_URL, {
        ...SOCKET_OPTIONS,
        auth: { token },
      });

      this.socket = socket;

      this.registerApplicationListeners(socket);

      this.registerLifecycleListeners(socket);

      await new Promise<void>((resolve, reject) => {
        const onConnect = () => {
          cleanup();
          resolve();
        };

        const onError = (error: Error) => {
          cleanup();
          reject(error);
        };

        const cleanup = () => {
          socket.off("connect", onConnect);
          socket.off("connect_error", onError);
        };

        socket.once("connect", onConnect);
        socket.once("connect_error", onError);

        socket.connect();
      });

      if (generation !== this.generation) {
        socket.disconnect();
        return;
      }

      console.log("SOCKET CONNECTED:", socket.id);

    } catch (error) {
      console.warn("SOCKET CONNECTION FAILED:", error);

      // Clean up failed initial connection.
      if (generation === this.generation) {
        const failedSocket = this.socket;

        this.socket = null;
        this.joinedRooms.clear();

        failedSocket?.removeAllListeners();
        failedSocket?.disconnect();

        this.notifyConnectionChange();
      }

      throw error;
    }
  }

  // ------------------------------------------------
  // LIFECYCLE LISTENERS
  // ------------------------------------------------

  private registerLifecycleListeners(socket: Socket): void {
    socket.on("connect", () => {
      console.log("SOCKET CONNECTED:", socket.id);

      this.joinedRooms.clear();

      this.notifyConnectionChange();

      this.rejoinBookings();
    });

    socket.on("disconnect", (reason) => {
      console.log("SOCKET DISCONNECTED:", reason);

      this.joinedRooms.clear();

      this.notifyConnectionChange();
    });

    socket.on("connect_error", (error) => {
      console.warn("SOCKET CONNECT ERROR:", error.message);

      this.notifyConnectionChange();
    });

    socket.io.on("reconnect_attempt", (attempt) => {
      console.log("SOCKET RECONNECT ATTEMPT:", attempt);
    });

    socket.io.on("reconnect", (attempt) => {
      console.log("SOCKET RECONNECTED:", attempt);
    });

    socket.io.on("reconnect_failed", () => {
      console.warn("SOCKET RECONNECTION FAILED");
    });

    socket.on("joined-booking", (data) => {
      if (data.success) {
        this.joinedRooms.add(Number(data.bookingId));
      }

      console.log("BOOKING JOINED:", data);
    });

    socket.on("join-error", (data) => {
      console.warn("BOOKING JOIN ERROR:", data);
    });
  }

  // ------------------------------------------------
  // APPLICATION EVENT LISTENERS
  // ------------------------------------------------

  private registerApplicationListeners(socket: Socket): void {
    this.listeners.forEach((callbacks, event) => {
      callbacks.forEach((callback) => {
        socket.on(event, callback);
      });
    });
  }

  // ------------------------------------------------
  // CONNECTION STATE
  // ------------------------------------------------

  private notifyConnectionChange(): void {
    const connected = this.isConnected();

    this.connectionListeners.forEach((callback) => {
      callback(connected);
    });
  }

  onConnectionChange(
    callback: ConnectionListener
  ): () => void {
    this.connectionListeners.add(callback);

    callback(this.isConnected());

    return () => {
      this.connectionListeners.delete(callback);
    };
  }

  isConnected(): boolean {
    return this.socket?.connected ?? false;
  }

  getSocketId(): string | undefined {
    return this.socket?.id;
  }

  getSocket(): Socket | null {
    return this.socket;
  }

  // ------------------------------------------------
  // RECONNECT BOOKING ROOMS
  // ------------------------------------------------

  private rejoinBookings(): void {
    if (!this.socket?.connected) return;

    this.desiredRooms.forEach((bookingId) => {
      this.socket?.emit("join-booking", {
        bookingId,
      });
    });
  }

  // ------------------------------------------------
  // BOOKING ROOM MANAGEMENT
  // ------------------------------------------------

  async joinBooking(bookingId: number): Promise<boolean> {
    const id = Number(bookingId);

    if (!Number.isInteger(id) || id <= 0) {
      console.warn("Invalid booking ID");
      return false;
    }

    this.desiredRooms.add(id);

    try {
      await this.connect();

      if (!this.socket?.connected) {
        return false;
      }

      if (!this.joinedRooms.has(id)) {
        this.socket.emit("join-booking", {
          bookingId: id,
        });
      }

      return true;

    } catch (error) {
      console.warn("JOIN BOOKING FAILED:", error);
      return false;
    }
  }

  leaveBooking(bookingId: number): void {
    const id = Number(bookingId);

    this.desiredRooms.delete(id);
    this.joinedRooms.delete(id);

    if (!this.socket?.connected) return;

    this.socket.emit("leave-booking", {
      bookingId: id,
    });
  }

  // ------------------------------------------------
  // GENERIC EMIT
  // ------------------------------------------------

  async emit<K extends keyof SocketEvents>(
    event: K,
    data: any
  ): Promise<boolean> {
    try {
      await this.connect();

      if (!this.socket?.connected) {
        console.warn("SOCKET NOT CONNECTED:", event);
        return false;
      }

      this.socket.emit(event as string, data);

      return true;

    } catch (error) {
      console.warn("SOCKET EMIT ERROR:", event, error);
      return false;
    }
  }

  // ------------------------------------------------
  // EMIT WITH SERVER ACKNOWLEDGEMENT
  // Requires corresponding backend acknowledgement.
  // ------------------------------------------------

  async emitWithAck<T = any>(
    event: string,
    data: any,
    timeout = 10000
  ): Promise<T> {
    await this.connect();

    if (!this.socket?.connected) {
      throw new Error("Socket is not connected");
    }

    return new Promise<T>((resolve, reject) => {
      this.socket!
        .timeout(timeout)
        .emit(event, data, (error: Error | null, response: T) => {
          if (error) {
            reject(error);
            return;
          }

          resolve(response);
        });
    });
  }

  // ------------------------------------------------
  // WORKER LOCATION
  // ------------------------------------------------

  async updateWorkerLocation(
    bookingId: number,
    latitude: number,
    longitude: number,
    speed?: number,
    heading?: number
  ): Promise<boolean> {
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return false;
    }

    return this.emit("worker-location-update", {
      bookingId,
      latitude,
      longitude,
      speed,
      heading,
    });
  }

  // ------------------------------------------------
  // USER LOCATION
  // ------------------------------------------------

  async updateUserLocation(
    bookingId: number,
    latitude: number,
    longitude: number
  ): Promise<boolean> {
    if (
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return false;
    }

    return this.emit("update-user-location", {
      bookingId,
      latitude,
      longitude,
    });
  }

  // ------------------------------------------------
  // JOB STATUS
  // ------------------------------------------------

  async updateJobStatus(
    bookingId: number,
    status: JobStatus | "started",
    otp?: string
  ): Promise<boolean> {
    return this.emit("job-status-change", {
      bookingId,
      status,
      ...(otp ? { otp } : {}),
    });
  }

  // ------------------------------------------------
  // TRAIN UPDATE
  // ------------------------------------------------

  async updateTrain(
    bookingId: number,
    data: {
      trainStatus?: string;
      coachNumber?: string;
      estimatedArrival?: string;
    }
  ): Promise<boolean> {
    return this.emit("update-train", {
      bookingId,
      ...data,
    });
  }

  // ------------------------------------------------
  // CHAT
  // ------------------------------------------------

  async sendChatMessage(
    bookingId: number,
    message: string
  ): Promise<boolean> {
    const trimmed = message?.trim();
    if (!trimmed) return false;
  
    // Guard against disconnection — emit() already does this, but
    // it's worth logging for debugging
    if (!this.isConnected()) {
      console.warn("sendChatMessage: socket not connected");
      return false;
    }
  
    if (trimmed.length > 2000) {
      console.warn("sendChatMessage: message exceeds 2000 chars");
      return false;
    }
  
    return this.emit("chat-message", {
      bookingId: Number(bookingId),
      message: trimmed,
    });
  }
  // ------------------------------------------------
  // LISTENER MANAGEMENT
  // ------------------------------------------------

  on<K extends keyof SocketEvents>(
    event: K,
    callback: SocketListener<SocketEvents[K]>
  ): () => void {
    const key = event as string;

    if (!this.listeners.has(key)) {
      this.listeners.set(key, new Set());
    }

    const callbacks = this.listeners.get(key)!;

    callbacks.add(callback);

    this.socket?.on(key, callback);

    return () => {
      this.socket?.off(key, callback);

      callbacks.delete(callback);

      if (callbacks.size === 0) {
        this.listeners.delete(key);
      }
    };
  }

  off<K extends keyof SocketEvents>(
    event: K,
    callback?: SocketListener<SocketEvents[K]>
  ): void {
    const key = event as string;

    if (callback) {
      this.socket?.off(key, callback);

      const callbacks = this.listeners.get(key);

      callbacks?.delete(callback);

      if (callbacks?.size === 0) {
        this.listeners.delete(key);
      }

      return;
    }

    const callbacks = this.listeners.get(key);

    callbacks?.forEach((cb) => {
      this.socket?.off(key, cb);
    });

    this.listeners.delete(key);
  }

  // ------------------------------------------------
  // DISCONNECT / LOGOUT
  // ------------------------------------------------

  disconnect(): void {
    this.generation++;

    const socket = this.socket;

    this.socket = null;

    this.connecting = null;

    this.authToken = null;

    this.desiredRooms.clear();

    this.joinedRooms.clear();

    if (socket) {
      socket.removeAllListeners();
      socket.disconnect();
    }

    this.notifyConnectionChange();
  }

  // ------------------------------------------------
  // AUTH TOKEN REFRESH
  // ------------------------------------------------

  async refreshAuthentication(): Promise<void> {
    const token = await AsyncStorage.getItem('authToken');

    if (!token) {
      this.disconnect();
      return;
    }

    if (token === this.authToken && this.socket) {
      return;
    }

    const rooms = new Set(this.desiredRooms);

    this.disconnect();

    rooms.forEach((id) => this.desiredRooms.add(id));

    await this.connect();
  }
}

// --------------------------------------------------
// SINGLETON INSTANCE
// --------------------------------------------------

export const socketService = new SocketService();
