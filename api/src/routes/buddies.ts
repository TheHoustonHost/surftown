import { Router } from 'express';
import { prisma } from '../index.js';
import { AuthRequest } from '../middleware/auth.js';

const router = Router();

// Get my buddies (accepted)
router.get('/', async (req: AuthRequest, res) => {
  const buddies = await prisma.buddy.findMany({
    where: { userId: req.userId!, status: 'accepted' },
    include: {
      buddy: {
        select: { id: true, username: true, displayName: true, avatarUrl: true, status: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(buddies.map((b: { buddy: { id: string; username: string; displayName: string; avatarUrl: string | null; status: string; }; id: string; userId: string; buddyId: string; status: string; createdAt: Date; }) => ({ ...b, buddy: b.buddy })));
});

// Get pending requests
router.get('/requests', async (req: AuthRequest, res) => {
  const incoming = await prisma.buddy.findMany({
    where: { buddyId: req.userId!, status: 'pending' },
    include: {
      user: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
    },
  });
  res.json(incoming);
});

// Search users to add
router.get('/suggestions', async (req: AuthRequest, res) => {
  const users = await prisma.user.findMany({
    where: {
      id: { not: req.userId! },
      NOT: [
        { buddiesAsUser: { some: { buddyId: req.userId! } } },
        { buddiesAsBuddy: { some: { userId: req.userId! } } },
      ],
    },
    select: { id: true, username: true, displayName: true, avatarUrl: true, status: true },
    take: 20,
  });
  res.json(users);
});

// Send buddy request
router.post('/request', async (req: AuthRequest, res) => {
  const { buddyId, buddyUsername } = req.body;

  let targetUserId = buddyId;
  if (!targetUserId && buddyUsername) {
    const targetUser = await prisma.user.findUnique({ where: { username: buddyUsername } });
    if (!targetUser) return res.status(404).json({ error: 'User not found' });
    targetUserId = targetUser.id;
  }

  if (!targetUserId) return res.status(400).json({ error: 'buddyId or buddyUsername required' });
  if (targetUserId === req.userId) return res.status(400).json({ error: "Can't add yourself" });

  const existing = await prisma.buddy.findFirst({
    where: { userId: req.userId!, buddyId: targetUserId },
  });
  if (existing) return res.status(409).json({ error: 'Request already exists' });

  const buddy = await prisma.user.findUnique({ where: { id: targetUserId } });
  if (!buddy) return res.status(404).json({ error: 'User not found' });

  const request = await prisma.buddy.create({
    data: { userId: req.userId!, buddyId: targetUserId },
    include: {
      buddy: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
    },
  });

  await prisma.notification.create({
    data: { userId: targetUserId, type: 'follow', actorId: req.userId! },
  });

  res.status(201).json(request);
});

// Accept or decline request
router.patch('/:id', async (req: AuthRequest, res) => {
  const { status } = req.body;
  if (!['accepted', 'declined'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }

  const request = await prisma.buddy.findUnique({ where: { id: req.params.id } });
  if (!request || request.userId !== req.userId) {
    return res.status(404).json({ error: 'Request not found' });
  }

  if (status === 'accepted') {
    await prisma.$transaction([
      prisma.buddy.update({ where: { id: req.params.id }, data: { status: 'accepted' } }),
      prisma.buddy.upsert({
        where: { userId_buddyId: { userId: req.userId!, buddyId: request.buddyId } },
        create: { userId: req.userId!, buddyId: request.buddyId, status: 'accepted' },
        update: { status: 'accepted' },
      }),
    ]);
  } else {
    await prisma.buddy.delete({ where: { id: req.params.id } });
  }

  res.json({ ok: true });
});

// Remove buddy
router.delete('/:id', async (req: AuthRequest, res) => {
  const buddy = await prisma.buddy.findUnique({ where: { id: req.params.id } });
  if (!buddy) return res.status(404).json({ error: 'Not found' });
  if (buddy.userId !== req.userId && buddy.buddyId !== req.userId) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  await prisma.$transaction([
    prisma.buddy.deleteMany({
      where: {
        OR: [
          { userId: buddy.userId, buddyId: buddy.buddyId },
          { userId: buddy.buddyId, buddyId: buddy.userId },
        ],
      },
    }),
  ]);
  res.json({ ok: true });
});

export default router;
