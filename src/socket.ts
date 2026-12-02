import { Server as HttpServer } from "http";
import { Server as SocketIOServer, Socket } from "socket.io";
import ChatMessage from "./models/chatMessage";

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
      origin: true,
      methods: ["GET", "POST"],
      credentials: true,
    },
    transports: ["websocket", "polling"],
  });

  io.on("connection", (socket: Socket) => {
    const socketId = socket.id;
    console.log(`[Socket.IO] Client connected: ${socketId}`);

    // Join conversation room and immediately send persisted message history
    socket.on(
      "join_thread",
      async (data: {
        threadId: string;
        user?: { name: string; role: string };
      }) => {
        const { threadId, user } = data || {};
        if (!threadId || threadId === "room-empty") return;

        socket.join(threadId);
        console.log(
          `[Socket.IO] Socket ${socketId} (${user?.name || "Anonymous"}) joined room: ${threadId}`
        );

        try {
          const history = await ChatMessage.find({ roomId: threadId })
            .sort({ createdAt: 1 })
            .limit(150)
            .lean();

          const formatted: RealtimeMessage[] = history.map((m: any) => ({
            id: String(m._id),
            threadId: m.roomId,
            senderName: m.senderName,
            senderRole: m.senderRole,
            senderEmail: m.senderEmail || "",
            text: m.text,
            time:
              m.time ||
              new Date(m.createdAt).toLocaleTimeString([], {
                hour: "numeric",
                minute: "2-digit",
              }),
            attachmentName: m.attachmentName || undefined,
            createdAt: new Date(m.createdAt).toISOString(),
          }));

          socket.emit("thread_history", {
            threadId,
            messages: formatted,
          });
        } catch (err) {
          console.error("[Socket.IO] Failed to load chat history:", err);
        }

        socket.to(threadId).emit("user_joined", {
          threadId,
          user: user || { name: "Participant", role: "guest" },
          timestamp: new Date().toISOString(),
        });
      }
    );

    socket.on("leave_thread", (data: { threadId: string }) => {
      const { threadId } = data || {};
      if (!threadId) return;
      socket.leave(threadId);
    });

    // Save to MongoDB and broadcast to everyone in the thread room
    socket.on(
      "send_message",
      async (data: {
        threadId: string;
        senderName: string;
        senderRole: "instructor" | "student" | "admin";
        senderEmail?: string;
        text: string;
        time?: string;
        attachmentName?: string;
      }) => {
        if (!data || !data.threadId || !data.text?.trim()) return;

        const now = new Date();
        const timeStr =
          data.time ||
          now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

        let persistedId = `msg-${Date.now()}-${Math.random()
          .toString(36)
          .substring(2, 6)}`;

        const cleanSenderEmail = (data.senderEmail || "").toLowerCase().trim();

        try {
          const saved = await new ChatMessage({
            roomId: data.threadId,
            senderName: data.senderName,
            senderRole: data.senderRole,
            senderEmail: cleanSenderEmail,
            text: data.text.trim(),
            time: timeStr,
            attachmentName: data.attachmentName || "",
            readBy: cleanSenderEmail ? [cleanSenderEmail] : [],
          }).save();
          persistedId = String(saved._id);
        } catch (err) {
          console.error("[Socket.IO] Failed to persist chat message:", err);
        }

        const newMsg: RealtimeMessage = {
          id: persistedId,
          threadId: data.threadId,
          senderName: data.senderName,
          senderRole: data.senderRole,
          senderEmail: cleanSenderEmail,
          text: data.text.trim(),
          time: timeStr,
          attachmentName: data.attachmentName,
          createdAt: now.toISOString(),
        };

        io?.to(data.threadId).emit("new_message", newMsg);

        io?.emit("thread_preview_update", {
          id: persistedId,
          threadId: data.threadId,
          lastMessage: newMsg.text,
          lastMessageTime: timeStr,
          senderName: newMsg.senderName,
          senderEmail: cleanSenderEmail,
          senderRole: newMsg.senderRole,
          attachmentName: newMsg.attachmentName || "",
          createdAt: newMsg.createdAt,
        });
      }
    );

    socket.on("typing", (data: TypingEvent) => {
      if (!data || !data.threadId) return;
      socket.to(data.threadId).emit("user_typing", data);
    });

    socket.on(
      "mark_thread_read",
      (data: { threadId: string; readerName?: string }) => {
        if (!data || !data.threadId) return;
        socket.to(data.threadId).emit("thread_read", {
          threadId: data.threadId,
          readerName: data.readerName,
          timestamp: new Date().toISOString(),
        });
      }
    );

    socket.on("disconnect", (reason) => {
      console.log(
        `[Socket.IO] Client disconnected: ${socketId} (Reason: ${reason})`
      );
    });
  });

  return io;
}

export function getIO(): SocketIOServer {
  if (!io) {
    throw new Error(
      "Socket.IO server has not been initialized. Call initSocket first."
    );
  }
  return io;
}
