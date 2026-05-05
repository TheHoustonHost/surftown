import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../index.js';
import { z } from 'zod';
import { parseToken } from '../middleware/auth.js';

const router = Router();

const registerSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(20).regex(/^[a-zA-Z0-9_]+$/),
  password: z.string().min(6),
  displayName: z.string().min(1).max(50),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

function signToken(userId: string) {
  return jwt.sign({ userId }, process.env.JWT_SECRET!, { expiresIn: '7d' });
}

router.post('/register', async (req, res) => {
  try {
    const { email, username, password, displayName } = registerSchema.parse(req.body);

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
    });
    if (existing) {
      return res.status(409).json({ error: 'Email or username already taken' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email, username, displayName, passwordHash },
    });

    const token = signToken(user.id);
    res.status(201).json({ token, user: { id: user.id, email, username, displayName } });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.errors });
    }
    console.error(err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { status: 'online' },
    });

    const token = signToken(user.id);
    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        username: user.username,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        status: 'online',
      },
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return res.status(400).json({ error: err.errors });
    }
    console.error(err);
    res.status(500).json({ error: 'Login failed' });
  }
});

router.get('/me', (req, res) => {
  const userId = parseToken(req.headers.authorization);
  if (!userId) return res.status(401).json({ error: 'Unauthorized' });

  prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, email: true, username: true, displayName: true, avatarUrl: true, bio: true, status: true },
  }).then((user: { id: string; email: string; username: string; displayName: string; avatarUrl: string | null; bio: string | null; status: string } | null) => {
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  }).catch(() => res.status(401).json({ error: 'Invalid token' }));
});

router.post('/logout', (req, res) => {
  const userId = parseToken(req.headers.authorization);
  if (userId) {
    // Fire-and-forget status update
    prisma.user.update({
      where: { id: userId },
      data: { status: 'offline' },
    }).catch(() => {});
  }
  res.json({ ok: true });
});

export default router;