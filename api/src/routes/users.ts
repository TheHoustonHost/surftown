import { Router } from 'express';
import { prisma } from '../index.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';

const router = Router();

router.get('/search', authMiddleware, async (req: AuthRequest, res) => {
  const q = (req.query.q as string || '').trim();
  if (q.length < 2) return res.json([]);

  const users = await prisma.user.findMany({
    where: {
      OR: [
        { username: { contains: q, mode: 'insensitive' } },
        { displayName: { contains: q, mode: 'insensitive' } },
      ],
    },
    select: { id: true, username: true, displayName: true, avatarUrl: true, status: true },
    take: 20,
  });
  res.json(users);
});

router.get('/me', authMiddleware, async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.userId! },
    select: {
      id: true, username: true, displayName: true, email: true, avatarUrl: true,
      bio: true, status: true, lastSeen: true, createdAt: true,
      _count: { select: { posts: true, buddiesAsUser: { where: { status: 'accepted' } } } },
    },
  });
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({
    ...user,
    postsCount: user._count.posts,
    buddiesCount: user._count.buddiesAsUser,
  });
});

router.get('/:username', authMiddleware, async (req: AuthRequest, res) => {
  const username = req.params.username;
  const currentUserId = (req as AuthRequest).userId!;

  const user = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true, username: true, displayName: true, avatarUrl: true, bio: true,
      status: true, lastSeen: true, createdAt: true,
      _count: { select: { posts: true, buddiesAsUser: { where: { status: 'accepted' } } } },
    },
  });
  if (!user) return res.status(404).json({ error: 'User not found' });

  const buddyRelation = await prisma.buddy.findFirst({
    where: { userId: currentUserId, buddyId: user.id },
  });

  res.json({
    ...user,
    postsCount: user._count.posts,
    buddiesCount: user._count.buddiesAsUser,
    isBuddy: buddyRelation?.status === 'accepted',
    buddyRequestStatus: buddyRelation?.status || null,
  });
});

router.patch('/me', authMiddleware, async (req: AuthRequest, res) => {
  const { displayName, bio, avatarUrl } = req.body;
  const user = await prisma.user.update({
    where: { id: (req as AuthRequest).userId! },
    data: { displayName, bio, avatarUrl },
    select: { id: true, username: true, displayName: true, avatarUrl: true, bio: true },
  });
  res.json(user);
});

export default router;