import { Router } from 'express';
import { prisma } from '../index.js';
import { AuthRequest } from '../middleware/auth.js';
import { z } from 'zod';
import { emitNewPost } from '../lib/socket.js';

const router = Router();

const postSchema = z.object({
  content: z.string().min(1).max(5000),
  mediaUrl: z.string().optional(),
  mediaType: z.enum(['image', 'video']).optional(),
});

// Get feed posts
router.get('/', async (req: AuthRequest, res) => {
  const cursor = req.query.cursor as string | undefined;
  const limit = Math.min(parseInt(req.query.limit as string) || 20, 50);
  const userId = req.userId!;

  // Get buddy IDs for feed
  const buddies = await prisma.buddy.findMany({
    where: { userId, status: 'accepted' },
    select: { buddyId: true },
  });
  const feedUserIds = [userId, ...buddies.map((b: { buddyId: string }) => b.buddyId)];

  const posts = await prisma.post.findMany({
    where: { authorId: { in: feedUserIds } },
    include: {
      author: { select: { id: true, username: true, displayName: true, avatarUrl: true, status: true } },
      reactions: { select: { type: true, userId: true } },
      _count: { select: { comments: true } },
    },
    orderBy: { createdAt: 'desc' },
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });

  const hasMore = posts.length > limit;
  const items = hasMore ? posts.slice(0, -1) : posts;

  const formatted = items.map((post: any) => ({
    ...post,
    reactions: groupReactions(post.reactions),
    commentsCount: post._count.comments,
    userReaction: post.reactions.find((r: any) => r.userId === userId)?.type,
  }));

  res.json({
    posts: formatted,
    nextCursor: hasMore ? items[items.length - 1].id : null,
  });
});

// Create post
router.post('/', async (req: AuthRequest, res) => {
  try {
    const parsed = postSchema.parse(req.body);
    const post = await prisma.post.create({
      data: {
        authorId: req.userId!,
        content: parsed.content,
        mediaUrl: parsed.mediaUrl,
        mediaType: parsed.mediaType,
      },
      include: {
        author: { select: { id: true, username: true, displayName: true, avatarUrl: true, status: true } },
      },
    });

    const formatted = {
      ...post,
      reactions: [],
      commentsCount: 0,
      userReaction: undefined,
    };

    emitNewPost(req.app.get('io'), formatted);
    res.status(201).json(formatted);
  } catch (err) {
    if (err instanceof z.ZodError) return res.status(400).json({ error: err.errors });
    throw err;
  }
});

// Delete post
router.delete('/:id', async (req: AuthRequest, res) => {
  const post = await prisma.post.findUnique({ where: { id: req.params.id } });
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (post.authorId !== req.userId) return res.status(403).json({ error: 'Forbidden' });

  await prisma.post.delete({ where: { id: req.params.id } });
  res.json({ ok: true });
});

// Get user's posts
router.get('/user/:userId', async (req: AuthRequest, res) => {
  const posts = await prisma.post.findMany({
    where: { authorId: req.params.userId },
    include: {
      author: { select: { id: true, username: true, displayName: true, avatarUrl: true, status: true } },
      reactions: { select: { type: true, userId: true } },
      _count: { select: { comments: true } },
    },
    orderBy: { createdAt: 'desc' },
  });

  res.json(posts.map((post: any) => ({
    ...post,
    reactions: groupReactions(post.reactions),
    commentsCount: post._count.comments,
    userReaction: post.reactions.find((r: any) => r.userId === req.userId)?.type,
  })));
});

// React to post
router.post('/:postId/react', async (req: AuthRequest, res) => {
  const { type } = req.body;
  const validTypes = ['like', 'love', 'laugh', 'wow', 'sad', 'angry'];
  if (!validTypes.includes(type)) return res.status(400).json({ error: 'Invalid reaction type' });

  const post = await prisma.post.findUnique({ where: { id: req.params.postId } });
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const existing = await prisma.reaction.findUnique({
    where: { postId_userId: { postId: req.params.postId, userId: req.userId! } },
  });

  if (existing) {
    if (existing.type === type) {
      // Remove reaction if same type
      await prisma.reaction.delete({ where: { id: existing.id } });
    } else {
      // Update reaction type
      await prisma.reaction.update({ where: { id: existing.id }, data: { type } });
    }
  } else {
    await prisma.reaction.create({
      data: { postId: req.params.postId, userId: req.userId!, type },
    });

    // Notify post author
    if (post.authorId !== req.userId) {
      await prisma.notification.create({
        data: { userId: post.authorId, type: 'like', actorId: req.userId!, targetId: post.id },
      });
    }
  }

  const reactions = await prisma.reaction.findMany({
    where: { postId: req.params.postId },
    select: { type: true },
  });

  res.json({ reactions: groupReactions(reactions) });
});

// Get comments for post
router.get('/:postId/comments', async (req: AuthRequest, res) => {
  const comments = await prisma.comment.findMany({
    where: { postId: req.params.postId, parentId: null },
    include: {
      author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      replies: {
        include: {
          author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
  res.json(comments);
});

// Add comment
router.post('/:postId/comments', async (req: AuthRequest, res) => {
  const { content, parentId } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: 'Content required' });

  const post = await prisma.post.findUnique({ where: { id: req.params.postId } });
  if (!post) return res.status(404).json({ error: 'Post not found' });

  const comment = await prisma.comment.create({
    data: { postId: req.params.postId, authorId: req.userId!, content, parentId },
    include: {
      author: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
    },
  });

  // Notify post author
  if (post.authorId !== req.userId) {
    await prisma.notification.create({
      data: { userId: post.authorId, type: 'comment', actorId: req.userId!, targetId: post.id },
    });
  }

  res.status(201).json(comment);
});

function groupReactions(reactions: { type: string }[]) {
  const map: Record<string, number> = {};
  for (const r of reactions) {
    map[r.type] = (map[r.type] || 0) + 1;
  }
  return Object.entries(map).map(([type, count]) => ({ type, count }));
}

export default router;