import { Server as SocketIOServer } from 'socket.io';
import jwt from 'jsonwebtoken';

interface ConnectedUser {
  socketId: string;
  userId: string;
}

const connectedUsers = new Map<string, ConnectedUser>();

export function setupSocket(io: SocketIOServer) {
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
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
    const userId = (socket as any).userId;
    connectedUsers.set(userId, { socketId: socket.id, userId });

    // Broadcast online status
    io.emit('user:online', { userId });

    // Handle direct messages
    socket.on('message:send', (data: { receiverId: string; content: string }) => {
      const receiver = connectedUsers.get(data.receiverId);
      if (receiver) {
        io.to(receiver.socketId).emit('message:new', {
          senderId: userId,
          content: data.content,
        });
      }
    });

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
      io.emit('user:offline', { userId });
    });
  });
}

export function emitNotification(io: SocketIOServer, userId: string, notification: any) {
  const user = connectedUsers.get(userId);
  if (user) {
    io.to(user.socketId).emit('notification:new', notification);
  }
}

export function emitNewPost(io: SocketIOServer, post: any) {
  io.emit('post:new', post);
}

export function emitNewStory(io: SocketIOServer, story: any) {
  io.emit('story:new', story);
}