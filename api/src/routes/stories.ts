import { Router } from 'express';
import { prisma } from '../index.js';
import { AuthRequest } from '../middleware/auth.js';

const router = Router();

// Get active stories from buddies + own, deduplicated by author (latest only)
router.get('/', async (req: AuthRequest, res) => {
  const buddies = await prisma.buddy.findMany({
    where: { userId: req.userId!, status: 'accepted' },
    select: { buddyId: true },
  });
  const buddyIds = buddies.map((b: { buddyId: string }) => b.buddyId);
  const allIds = [...new Set([req.userId!, ...buddyIds])];

  const stories = await prisma.story.findMany({
    where: {
      authorId: { in: allIds },
      expiresAt: { gt: new Date() },
    },
    include: {
      author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      views: { where: { userId: req.userId! }, select: { id: true }, take: 1 },
    },
    orderBy: { createdAt: 'desc' },
  });

  // Deduplicate: keep only latest story per author
  const byAuthor = new Map<string, typeof stories[0]>();
  for (const s of stories) {
    if (!byAuthor.has(s.authorId)) byAuthor.set(s.authorId, s);
  }

  const deduplicated = Array.from(byAuthor.values());
  res.json(deduplicated.map(s => ({ ...s, viewed: s.views.length > 0 })));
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
  res.status(201).json({ ...story, viewed: false });
});

// Mark story as viewed
router.post('/:id/view', async (req: AuthRequest, res) => {
  await prisma.storyView.upsert({
    where: { storyId_userId: { storyId: req.params.id, userId: req.userId! } },
    create: { storyId: req.params.id, userId: req.userId! },
    update: {},
  });
  res.json({ ok: true });
});

// Delete own story
router.delete('/:id', async (req: AuthRequest, res) => {
  const story = await prisma.story.findUnique({ where: { id: req.params.id } });
  if (!story) return res.status(404).json({ error: 'Story not found' });
  if (story.authorId !== req.userId) return res.status(403).json({ error: 'Forbidden' });

  await prisma.story.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// Background: auto-delete expired stories (runs on demand, can be called periodically)
// Exposed as a GET so it can be triggered by a cron job or health check
router.get('/cleanup', async (_req, res) => {
  const result = await prisma.story.deleteMany({
    where: { expiresAt: { lt: new Date() } },
  });
  res.json({ deleted: result.count });
});

export default router;