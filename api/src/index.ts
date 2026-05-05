import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import { PrismaClient } from '@prisma/client';
import authRoutes from './routes/auth.js';
import userRoutes from './routes/users.js';
import buddyRoutes from './routes/buddies.js';
import postRoutes from './routes/posts.js';
import storyRoutes from './routes/stories.js';
import messageRoutes from './routes/messages.js';
import notificationRoutes from './routes/notifications.js';
import { authMiddleware } from './middleware/auth.js';
import { apiLimit, authLimit } from './middleware/rateLimit.js';
import { setupSocket, getOnlineUserIds } from './lib/socket.js';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const httpServer = createServer(app);

export const prisma = new PrismaClient();
export const io = new SocketIOServer(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(apiLimit);

// Public routes
app.use('/api/auth', authLimit, authRoutes);
app.use('/api/users', userRoutes);

// Protected routes
app.use('/api/buddies', authMiddleware, buddyRoutes);
app.use('/api/posts', authMiddleware, postRoutes);
app.use('/api/stories', authMiddleware, storyRoutes);
app.use('/api/messages', authMiddleware, messageRoutes);
app.use('/api/notifications', authMiddleware, notificationRoutes);

// Health check
app.get('/api/health', (_, res) => res.json({
  status: 'ok',
  time: new Date().toISOString(),
  onlineUsers: getOnlineUserIds().length,
}));

// Setup socket handlers
setupSocket(io);

// Make io accessible to routes via app
app.set('io', io);

const PORT = process.env.PORT || 3001;

async function main() {
  await prisma.$connect();
  console.log('📦 Database connected');

  httpServer.listen(PORT, () => {
    console.log(`🚀 SurfTown API running on port ${PORT}`);
  });
}

main().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

process.on('SIGTERM', async () => {
  await prisma.$disconnect();
  process.exit(0);
});
