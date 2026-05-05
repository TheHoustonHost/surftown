import { Router } from 'express';
import { prisma } from '../index.js';
import { AuthRequest } from '../middleware/auth.js';
import { emitMessage } from '../lib/socket.js';

const router = Router();

// Get chat list — must come before /:buddyId
router.get('/conversations', async (req: AuthRequest, res) => {
  const userId = req.userId!;

  const buddies = await prisma.buddy.findMany({
    where: { userId, status: 'accepted' },
    include: {
      buddy: { select: { id: true, username: true, displayName: true, avatarUrl: true, status: true } },
    },
  });

  const chats = await Promise.all(
    buddies.map(async (b: any) => {
      const lastMsg = await prisma.message.findFirst({
        where: {
          OR: [
            { senderId: userId, receiverId: b.buddyId },
            { senderId: b.buddyId, receiverId: userId },
          ],
        },
        orderBy: { createdAt: 'desc' },
      });
      const unread = await prisma.message.count({
        where: { senderId: b.buddyId, receiverId: userId, read: false },
      });
      return {
        buddy: b.buddy,
        lastMessage: lastMsg,
        unreadCount: unread,
      };
    })
  );

  res.json(chats.sort((a, b) =>
    (b.lastMessage?.createdAt?.toISOString() || '').localeCompare(a.lastMessage?.createdAt?.toISOString() || '')
  ));
});

// Get messages with a buddy
router.get('/:buddyId', async (req: AuthRequest, res) => {
  const cursor = req.query.cursor as string | undefined;
  const limit = Math.min(parseInt(req.query.limit as string) || 50, 100);
  const userId = req.userId!;
  const buddyId = req.params.buddyId;

  const messages = await prisma.message.findMany({
    where: {
      OR: [
        { senderId: userId, receiverId: buddyId },
        { senderId: buddyId, receiverId: userId },
      ],
    },
    orderBy: { createdAt: 'desc' },
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });

  await prisma.message.updateMany({
    where: { senderId: buddyId, receiverId: userId, read: false },
    data: { read: true },
  });

  const hasMore = messages.length > limit;
  const items = hasMore ? messages.slice(0, -1) : messages;

  res.json({ messages: items.reverse(), nextCursor: hasMore ? items[0].id : null });
});

// Send message
router.post('/', async (req: AuthRequest, res) => {
  const { receiverId, content } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: 'Content required' });
  if (receiverId === req.userId) return res.status(400).json({ error: 'Cannot message yourself' });

  const receiver = await prisma.user.findUnique({ where: { id: receiverId } });
  if (!receiver) return res.status(404).json({ error: 'User not found' });

  const message = await prisma.message.create({
    data: { senderId: req.userId!, receiverId, content },
  });

  await prisma.notification.create({
    data: { userId: receiverId, type: 'message', actorId: req.userId! },
  });

  // Emit via Socket.io for real-time delivery
  const io = req.app.get('io');
  emitMessage(io, receiverId, message);

  res.status(201).json(message);
});

export default router;
