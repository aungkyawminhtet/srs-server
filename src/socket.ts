import { Server as HttpServer } from "http";
import { Server as SocketIOServer, Socket } from "socket.io";

export interface RealtimeMessage {
  id: string;
  threadId: string;
  senderName: string;
  senderRole: "instructor" | "student" | "admin";
  senderEmail?: string;
  text: string;
  time: string;
  attachmentName?: string;
  createdAt: string;
}

export interface TypingEvent {
  threadId: string;
  userName: string;
  userRole: "instructor" | "student" | "admin";
  isTyping: boolean;
}

let io: SocketIOServer | null = null;

export function initSocket(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
      credentials: true,
    },
    transports: ["websocket", "polling"],
  });

  io.on("connection", (socket: Socket) => {
    const socketId = socket.id;
    console.log(`[Socket.IO] Client connected: ${socketId}`);

    // Join specific conversation room (e.g., "th-1", "th-admin", "lin", etc.)
    socket.on("join_thread", (data: { threadId: string; user?: { name: string; role: string } }) => {
      const { threadId, user } = data;
      if (!threadId) return;

      socket.join(threadId);
      console.log(`[Socket.IO] Socket ${socketId} (${user?.name || "Anonymous"}) joined room: ${threadId}`);

      // Notify others in room of online presence
      socket.to(threadId).emit("user_joined", {
        threadId,
        user: user || { name: "Participant", role: "guest" },
        timestamp: new Date().toISOString(),
      });
    });

    // Leave conversation room
    socket.on("leave_thread", (data: { threadId: string }) => {
      const { threadId } = data;
      if (!threadId) return;

      socket.leave(threadId);
      console.log(`[Socket.IO] Socket ${socketId} left room: ${threadId}`);
    });

    // Broadcast a new chat message to all clients in the thread room
    socket.on("send_message", (data: {
      threadId: string;
      senderName: string;
      senderRole: "instructor" | "student" | "admin";
      senderEmail?: string;
      text: string;
      time?: string;
      attachmentName?: string;
    }) => {
      if (!data || !data.threadId || !data.text) return;

      const now = new Date();
      const timeStr = data.time || now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

      const newMsg: RealtimeMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        threadId: data.threadId,
        senderName: data.senderName,
        senderRole: data.senderRole,
        senderEmail: data.senderEmail,
        text: data.text,
        time: timeStr,
        attachmentName: data.attachmentName,
        createdAt: now.toISOString(),
      };

      console.log(`[Socket.IO] Message received in ${data.threadId} from ${data.senderName}: "${data.text.substring(0, 30)}..."`);

      // Emit to everyone in the room (including the sender for synchronization)
      io?.to(data.threadId).emit("new_message", newMsg);

      // Also emit a general thread preview update to all connected clients
      io?.emit("thread_preview_update", {
        threadId: data.threadId,
        lastMessage: data.text,
        lastMessageTime: timeStr,
        senderName: data.senderName,
      });
    });

    // Real-time typing status
    socket.on("typing", (data: TypingEvent) => {
      if (!data || !data.threadId) return;
      socket.to(data.threadId).emit("user_typing", data);
    });

    // Read receipt event
    socket.on("mark_thread_read", (data: { threadId: string; readerName?: string }) => {
      if (!data || !data.threadId) return;
      socket.to(data.threadId).emit("thread_read", {
        threadId: data.threadId,
        readerName: data.readerName,
        timestamp: new Date().toISOString(),
      });
    });

    socket.on("disconnect", (reason) => {
      console.log(`[Socket.IO] Client disconnected: ${socketId} (Reason: ${reason})`);
    });
  });

  return io;
}

export function getIO(): SocketIOServer {
  if (!io) {
    throw new Error("Socket.IO server has not been initialized. Call initSocket first.");
  }
  return io;
}
