import { Server as SocketIOServer } from 'socket.io';
import jwt from 'jsonwebtoken';

interface ConnectedUser {
  socketId: string;
  userId: string;
}

const connectedUsers = new Map<string, ConnectedUser>();

export function setupSocket(io: SocketIOServer) {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token as string | undefined;
    if (!token) return next(new Error('Authentication error'));
    try {
      const payload = jwt.verify(token, process.env.JWT_SECRET!) as { userId: string };
      (socket as any).userId = payload.userId;
      next();
    } catch {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    const userId = (socket as any).userId as string;
    connectedUsers.set(userId, { socketId: socket.id, userId });

    // Broadcast online status to all connected clients
    io.emit('presence:online', { userId });

    // Handle typing indicator
    socket.on('typing:start', (data: { receiverId: string }) => {
      const receiver = connectedUsers.get(data.receiverId);
      if (receiver) {
        io.to(receiver.socketId).emit('typing:start', { userId });
      }
    });

    socket.on('typing:stop', (data: { receiverId: string }) => {
      const receiver = connectedUsers.get(data.receiverId);
      if (receiver) {
        io.to(receiver.socketId).emit('typing:stop', { userId });
      }
    });

    socket.on('disconnect', () => {
      connectedUsers.delete(userId);
      io.emit('presence:offline', { userId });
    });
  });
}

// Get online user IDs
export function getOnlineUserIds(): string[] {
  return Array.from(connectedUsers.keys());
}

// Emit to a specific user (for real-time messages from REST routes)
export function emitToUser(io: SocketIOServer, userId: string, event: string, data: any) {
  const user = connectedUsers.get(userId);
  if (user) {
    io.to(user.socketId).emit(event, data);
  }
}

export function emitNotification(io: SocketIOServer, userId: string, notification: any) {
  emitToUser(io, userId, 'notification:new', notification);
}

export function emitNewPost(io: SocketIOServer, post: any) {
  io.emit('post:new', post);
}

export function emitNewStory(io: SocketIOServer, story: any) {
  io.emit('story:new', story);
}

export function emitMessage(io: SocketIOServer, receiverId: string, message: any) {
  emitToUser(io, receiverId, 'message:new', message);
}
