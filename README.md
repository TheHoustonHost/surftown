# 🌊 SurfTown

> The Great Internet Place — AOL nostalgia meets modern social.

![SurfTown](https://img.shields.io/badge/Status-Building-success?style=flat-square)
![Node](https://img.shields.io/badge/Node-22+-green?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue?style=flat-square)

---

## ✨ Features

- 👥 **Buddy Lists** — Add friends, see who's online
- 📰 **Social Feed** — Posts with photos, reactions, comments
- 💬 **1:1 Messaging** — Real-time chat
- 📷 **Stories** — 24hr ephemeral posts
- 🔔 **Notifications** — Likes, comments, follows, messages
- 🌐 **Web App** — Full responsive experience
- 📱 **Mobile Ready** — iOS & Android via Capacitor

---

## 🏗️ Architecture

```
surftown/
├── web/               Next.js 14 (App Router) — Frontend
├── api/               Node.js + Express + TypeScript — Backend API
├── shared/            Shared TypeScript types
├── deploy/            Nginx config, Docker setup
├── docker-compose.yml
└── SPEC.md            Full technical specification
```

**Stack:**
- Frontend: Next.js 14, React 18, Zustand, Lucide Icons
- Backend: Node.js, Express, TypeScript, Prisma ORM
- Database: PostgreSQL 15
- Real-time: Socket.io
- Mobile: Capacitor (wraps web app)

---

## 🚀 Getting Started

### Prerequisites

- Node.js 22+
- PostgreSQL 15+ (or Docker)
- npm or pnpm

### 1. Clone & Install

```bash
cd surftown
npm install
```

### 2. Setup Database

```bash
# Create PostgreSQL database
createdb surftown

# Copy and edit env
cp api/.env.example api/.env
# Edit DATABASE_URL and JWT_SECRET

# Generate Prisma client
cd api && npm run db:generate

# Push schema to database
npm run db:push
```

### 3. Run API

```bash
cd api
npm run dev
# → API running at http://localhost:3001
```

### 4. Run Web

```bash
cd web
npm install
npm run dev
# → Web app at http://localhost:3000
```

### 5. (Optional) Add Mobile Platforms

```bash
cd web
npm run build
npx cap add ios
npx cap add android
npx cap sync
```

---

## 🐳 Deploy to VPS (DigitalOcean)

### 1. On your VPS

```bash
# Install Docker
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker $USER

# Install Docker Compose
sudo apt install docker-compose
```

### 2. Upload project

```bash
scp -r ./surftown user@your-vps:/home/user/
```

### 3. Configure environment

```bash
cd surftown
cp deploy/.env.production.example .env
# Edit .env with your values:
#   DATABASE_URL=postgresql://surftown:PASSWORD@db:5432/surftown
#   DB_USER=surftown
#   DB_PASSWORD=your_secure_password
#   JWT_SECRET=random_64_char_string
#   FRONTEND_URL=https://surftown.app
#   API_URL=https://surftown.app/api
#   WS_URL=https://surftown.app
```

### 4. Launch

```bash
docker-compose up -d
```

### 5. Setup Nginx + SSL

```bash
# Copy nginx config
sudo cp deploy/nginx-surftown.conf /etc/nginx/sites-available/surftown
sudo ln -s /etc/nginx/sites-available/surftown /etc/nginx/sites-enabled/

# Get SSL via Certbot
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d surftown.app

# Restart
sudo nginx -t && sudo systemctl reload nginx
```

---

## 📁 Project Structure (Key Files)

```
surftown/
├── web/
│   └── src/
│       ├── app/
│       │   ├── (auth)/          Login, register pages
│       │   ├── (main)/          Protected pages (feed, profile, etc.)
│       │   └── globals.css       Design system CSS variables + globals
│       ├── components/
│       │   ├── feed/            PostCard, PostComposer
│       │   ├── stories/         StoriesRing
│       │   └── ui/              (add: Button, Input, Card, Modal)
│       ├── stores/
│       │   └── authStore.ts     Zustand auth state
│       └── lib/
│           └── api.ts           API client
├── api/
│   └── src/
│       ├── index.ts             Express app entry
│       ├── routes/              auth, users, buddies, posts, stories, messages, notifications
│       ├── middleware/
│       │   └── auth.ts          JWT verification
│       └── lib/
│           └── socket.ts        Socket.io handlers
└── shared/
    └── types.ts                 Shared TypeScript interfaces
```

---

## 🎨 Design System

| Variable | Value | Use |
|----------|-------|-----|
| `--primary` | `#1E88E5` | Buttons, links, active states |
| `--secondary` | `#FFB300` | Accents, highlights (AOL gold nod) |
| `--background` | `#F5F7FA` | Page background |
| `--surface` | `#FFFFFF` | Cards, modals |
| `--text-primary` | `#1A1A2E` | Main text |
| `--text-muted` | `#6B7280` | Secondary text |
| `--success` | `#4CAF50` | Online indicators |
| `--error` | `#EF5350` | Errors, alerts |

**Fonts:** Poppins (headings), Inter (body), JetBrains Mono (timestamps)

---

## 🔌 API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | ❌ | Create account |
| POST | `/api/auth/login` | ❌ | Sign in |
| GET | `/api/auth/me` | ✅ | Get current user |
| GET | `/api/users/search?q=` | ✅ | Search users |
| GET | `/api/users/:username` | ✅ | Get user profile |
| GET | `/api/buddies` | ✅ | List buddies |
| POST | `/api/buddies/request` | ✅ | Send buddy request |
| GET | `/api/posts` | ✅ | Get feed |
| POST | `/api/posts` | ✅ | Create post |
| POST | `/api/posts/:id/react` | ✅ | React to post |
| GET | `/api/posts/:id/comments` | ✅ | Get comments |
| POST | `/api/posts/:id/comments` | ✅ | Add comment |
| GET | `/api/stories` | ✅ | Get active stories |
| GET | `/api/messages/:buddyId` | ✅ | Get chat messages |
| POST | `/api/messages` | ✅ | Send message |
| GET | `/api/notifications` | ✅ | Get notifications |

---

## 🔮 What's Next (Phase 2)

- [ ] Video posts / Reels
- [ ] Video calling
- [ ] Search (people + posts)
- [ ] Hashtags & trending
- [ ] Email notifications ("You've got mail!")
- [ ] Dark mode
- [ ] Desktop app (Electron)
- [ ] Gamification (points, achievements)
- [ ] PWA install prompt
- [ ] Push notifications (FCM / APNs)

---

## ⚖️ Legal Note

SurfTown is inspired by the *feel* of classic AOL — not a copy. We don't use AOL's branding, logos, or copyrighted phrases. "The Great Internet Place" nod is a tip of the hat; the execution is entirely original.

---

Built with 🛠️ by Ted for Big Boss