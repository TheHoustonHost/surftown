import { Router } from 'express';
import { prisma } from '../index.js';
import { AuthRequest } from '../middleware/auth.js';

const router = Router();

// Get active stories from buddies
router.get('/', async (req: AuthRequest, res) => {
  const buddies = await prisma.buddy.findMany({
    where: { userId: req.userId!, status: 'accepted' },
    select: { buddyId: true },
  });
  const buddyIds = buddies.map((b: { buddyId: string }) => b.buddyId);

  const stories = await prisma.story.findMany({
    where: {
      authorId: { in: [...buddyIds, req.userId!] },
      expiresAt: { gt: new Date() },
    },
    include: {
      author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json(stories);
});

// Create story
router.post('/', async (req: AuthRequest, res) => {
  const { mediaUrl } = req.body;
  if (!mediaUrl) return res.status(400).json({ error: 'mediaUrl required' });

  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const story = await prisma.story.create({
    data: { authorId: req.userId!, mediaUrl, expiresAt },
    include: {
      author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
    },
  });
  res.status(201).json(story);
});

// Delete own story
router.delete('/:id', async (req: AuthRequest, res) => {
  const story = await prisma.story.findUnique({ where: { id: req.params.id } });
  if (!story) return res.status(404).json({ error: 'Story not found' });
  if (story.authorId !== req.userId) return res.status(403).json({ error: 'Forbidden' });

  await prisma.story.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

export default router;