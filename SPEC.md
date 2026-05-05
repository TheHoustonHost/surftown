# SurfTown — Technical Specification

> AOL meets Facebook + X + Instagram: a unified social platform with nostalgic soul and modern muscle.

---

## 1. Concept & Vision

**SurfTown** is the Great Internet Place, reborn. It fuses the warmth and discoverability of classic AOL — buddy lists, chat rooms, the joy of "You've Got Mail!" — with the connectivity of modern social platforms.

The personality is **friendly, welcoming, slightly playful** — like walking into a neighborhood diner that somehow also has free WiFi and the best coffee in town. It's not trying to be cool. It's trying to be *home*.

---

## 2. Design Language

### Aesthetic Direction
**Neo-90s Warmth** — the comfort of AOL-era internet optimism, but executed with modern restraint. Think: the warmth of early web aesthetics without the visual noise.

### Color Palette
```
Primary:       #1E88E5  (Surf Blue — friendly, trustworthy)
Primary Dark:  #1565C0  (Hover/active states)
Secondary:     #FFB300  (Amber Gold — nostalgic highlight, AOL energy)
Background:    #F5F7FA  (Light gray-blue, easy on eyes)
Surface:       #FFFFFF  (Cards, modals)
Text Primary:  #1A1A2E  (Near-black, warm)
Text Muted:    #6B7280  (Secondary text)
Accent Green:  #4CAF50  (Online/active indicators)
Accent Red:    #EF5350  (Notifications, alerts)
```

### Typography
- **Headings:** `Poppins` (600, 700) — friendly, modern, geometric
- **Body:** `Inter` (400, 500) — crisp, readable
- **Mono/Code:** `JetBrains Mono` — for timestamps, IDs
- **AOL throwback accent:** `Georgia` for certain nostalgic touches (quotes, mail)

### Spatial System
- Base unit: 4px
- Component padding: 12px / 16px / 24px
- Card radius: 12px
- Button radius: 8px
- Max content width: 680px (feed), 1200px (full layouts)

### Motion Philosophy
- **Micro-interactions:** 150ms ease-out (buttons, toggles)
- **Page transitions:** 200ms ease-in-out
- **Modals/overlays:** 250ms with subtle scale (0.95 → 1.0)
- **Notifications:** slide-in 300ms with spring feel
- **No motion on data-heavy views** (chat, feed scroll) — performance > flash

### Visual Assets
- **Icons:** Lucide React (consistent, clean)
- **Avatar placeholders:** Gradient initials (first-letter-based)
- **Empty states:** Friendly illustrations with call-to-action copy
- **Loading:** Skeleton screens, not spinners

---

## 3. Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    SurfTown Ecosystem                    │
├──────────────┬──────────────────┬────────────────────────┤
│   SurfTown   │   SurfTown API   │    DigitalOcean VPS    │
│  Web (Next)  │  (Node/Express) │    (PostgreSQL + Redis)│
├──────────────┼──────────────────┼────────────────────────┤
│  Capacitor   │    Socket.io     │     Cloudflare CDN     │
│  iOS + Android│   Real-time     │     (future: S3 CDN)   │
└──────────────┴──────────────────┴────────────────────────┘
```

### Tech Stack

| Layer | Technology |
|-------|------------|
| Web Frontend | Next.js 14 (App Router) |
| Mobile | Capacitor (iOS + Android from same web app) |
| API Server | Node.js + Express + TypeScript |
| Database | PostgreSQL 15 |
| ORM | Prisma |
| Real-time | Socket.io |
| Cache / Sessions | Redis |
| Auth | JWT + Google OAuth |
| File Storage | Local filesystem (DigitalOcean Spaces future) |
| Search | Basic SQL LIKE (Elasticsearch future) |
| Hosting | DigitalOcean VPS (Ubuntu 22.04) |

---

## 4. Data Model

### Users
```prisma
User {
  id            String   @id @default(cuid())
  email         String   @unique
  username      String   @unique
  displayName   String
  passwordHash  String?
  avatarUrl     String?
  bio           String?
  status        String   @default("offline") // online | away | offline
  lastSeen      DateTime @default(now())
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
}
```

### Buddy Lists (Friends)
```prisma
Buddy {
  id        String   @id @default(cuid())
  userId    String
  buddyId   String
  status    String   @default("pending") // pending | accepted | blocked
  createdAt DateTime @default(now())
}
```

### Posts (Feed)
```prisma
Post {
  id        String   @id @default(cuid())
  authorId  String
  content   String
  mediaUrl  String?
  mediaType String?  // image | video | none
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

### Reactions
```prisma
Reaction {
  id        String   @id @default(cuid())
  postId    String
  userId    String
  type      String   // like | love | laugh | wow | sad | angry
  createdAt DateTime @default(now())
}
```

### Comments
```prisma
Comment {
  id        String   @id @default(cuid())
  postId    String
  authorId  String
  content   String
  parentId  String?  // for threading
  createdAt DateTime @default(now())
}
```

### Stories
```prisma
Story {
  id        String   @id @default(cuid())
  authorId  String
  mediaUrl  String
  expiresAt DateTime // createdAt + 24h
  createdAt DateTime @default(now())
}
```

### Messages (1:1 Chat)
```prisma
Message {
  id          String   @id @default(cuid())
  senderId    String
  receiverId  String
  content     String
  read        Boolean  @default(false)
  createdAt   DateTime @default(now())
}
```

### Notifications
```prisma
Notification {
  id        String   @id @default(cuid())
  userId    String
  type      String   // like | comment | follow | message | mention
  actorId   String   // who triggered it
  targetId  String?  // post/comment/etc ID
  read      Boolean  @default(false)
  createdAt DateTime @default(now())
}
```

---

## 5. API Design

### Auth
```
POST   /api/auth/register       { email, username, password, displayName }
POST   /api/auth/login          { email, password }
POST   /api/auth/google         { idToken }
GET    /api/auth/me             → User
POST   /api/auth/logout
```

### Users
```
GET    /api/users/:username     → User
PATCH  /api/users/me            { displayName, bio, avatarUrl }
GET    /api/users/search?q=     → User[]
```

### Buddies
```
GET    /api/buddies             → Buddy[]
POST   /api/buddies/request     { buddyId }
PATCH  /api/buddies/:id         { status } // accept / decline
DELETE /api/buddies/:id
```

### Posts (Feed)
```
GET    /api/posts               ?cursor=&limit= → Post[]
POST   /api/posts               { content, mediaUrl?, mediaType? }
DELETE /api/posts/:id
GET    /api/posts/user/:userId  → Post[]
```

### Reactions
```
POST   /api/posts/:postId/react { type }
DELETE /api/posts/:postId/react
GET    /api/posts/:postId/reactions → Reaction[]
```

### Comments
```
GET    /api/posts/:postId/comments → Comment[]
POST   /api/posts/:postId/comments { content, parentId? }
DELETE /api/comments/:id
```

### Stories
```
GET    /api/stories             → Story[] (active stories from buddies)
POST   /api/stories             { mediaUrl }
DELETE /api/stories/:id
```

### Messages
```
GET    /api/messages/:buddyId   ?cursor=&limit= → Message[]
POST   /api/messages            { receiverId, content }
PATCH  /api/messages/:id/read
```

### Notifications
```
GET    /api/notifications       ?unread=true → Notification[]
PATCH  /api/notifications/:id   { read }
POST   /api/notifications/read-all
```

### Real-time (Socket.io)
```
Events:
  user:online        → broadcast user came online
  user:offline       → broadcast user went offline
  message:new        → new 1:1 message
  notification:new    → new notification
  story:new          → buddy posted story
  post:new            → new post in feed
```

---

## 6. Frontend Structure

```
web/
├── app/
│   ├── (auth)/           # Login, register pages
│   ├── (main)/           # Authenticated layout
│   │   ├── feed/         # Home feed
│   │   ├── profile/[username]/
│   │   ├── buddies/      # Buddy list management
│   │   ├── messages/     # 1:1 chat
│   │   ├── stories/      # Stories viewer
│   │   └── notifications/
│   ├── globals.css
│   └── layout.tsx
├── components/
│   ├── ui/               # Buttons, inputs, cards, modals
│   ├── feed/             # Post card, reactions, comments
│   ├── chat/             # Message bubble, chat list
│   ├── stories/           # Story ring, story viewer
│   └── navigation/       # Bottom nav, sidebar
├── hooks/                # useAuth, useSocket, useBuddies...
├── lib/
│   ├── api.ts            # API client
│   ├── socket.ts         # Socket.io client
│   └── utils.ts
├── stores/               # Zustand stores
└── public/
```

### Pages
1. **Landing** — unauthenticated hero + login/register
2. **Feed** — infinite scroll, stories ring at top, create post
3. **Profile** — user info, posts grid, buddies
4. **Messages** — chat list + active chat
5. **Notifications** — grouped by type
6. **Buddy management** — search, add, pending requests

---

## 7. Mobile (Capacitor)

Same Next.js app wrapped via Capacitor:
- `npx cap add ios`
- `npx cap add android`
- Capacitor handles: camera, file system, push notifications (future)

Build command: `npm run build && npx cap sync`

---

## 8. Infrastructure (DigitalOcean)

### VPS Spec
- Ubuntu 22.04 LTS
- 2 vCPU / 4GB RAM / 80GB SSD (~$24/mo)
- Docker + Docker Compose for all services

### Services (Docker Compose)
```yaml
services:
  api:
    build: ./api
    restart: always
    ports: ["3001:3001"]
    environment:
      DATABASE_URL: postgresql://surftown:xxx@db:5432/surftown
      REDIS_URL: redis://cache:6379
      JWT_SECRET: ${JWT_SECRET}
    depends_on: [db, cache]

  web:
    build: ./web
    restart: always
    ports: ["3000:3000"]
    depends_on: [api]

  db:
    image: postgres:15
    restart: always
    environment:
      POSTGRES_DB: surftown
      POSTGRES_USER: surftown
      POSTGRES_PASSWORD: ${DB_PASSWORD}
    volumes: [pgdata:/var/lib/postgresql/data]

  cache:
    image: redis:7-alpine
    restart: always
    command: redis-server --appendonly yes
    volumes: [redisdata:/data]
```

### Nginx Reverse Proxy
- Handles SSL termination
- Routes `/api` → API container
- Everything else → Web container
- Cloudflare for DNS + CDN + SSL

---

## 9. Security

- Passwords hashed with bcrypt (12 rounds)
- JWT stored in httpOnly cookies (not localStorage)
- Rate limiting on auth endpoints (10/min per IP)
- CORS restricted to your domain
- File upload validation (type + size limits)
- SQL injection prevented by Prisma ORM
- XSS prevented by React's default escaping

---

## 10. MVP Scope — Phase 1

### Must Ship
- ✅ Email + password auth
- ✅ Google OAuth
- ✅ User profiles (view + edit)
- ✅ Buddy list (add, accept, remove)
- ✅ Create text post
- ✅ Create image post (upload)
- ✅ Reactions (all 6 types)
- ✅ Comments (top-level only)
- ✅ 1:1 messaging
- ✅ Online presence (green dot)
- ✅ Notifications (in-app)
- ✅ Stories (image only, 24hr)
- ✅ Web responsive
- ✅ Mobile via Capacitor (iOS + Android)
- ✅ Basic deployment config (Docker)

### Phase 2 (post-MVP)
- Video posts / Reels
- Video calls
- Search (people + posts)
- Hashtags + trends
- Email "You've Got Mail!" notifications
- Dark mode
- Desktop app (Electron?)
- Points / gamification

---

## 11. AOL Nostalgic Touches

These are *subtle nods*, not knockoffs:
- 🔔 "You've got mail!" notification sound (optional, off by default)
- 👥 Buddy list with online indicators (green dot = 🟢)
- 📰 "What's new?" — the post composer headline
- 🏠 "Home" — the feed tab
- 📷 "Share your moment" — story/post CTA
- 🔍 "Keyword" — search bar placeholder (easter egg)

No reproducing:
- ❌ AOL logos, icons, or branding
- ❌ The exact "You've got mail!" pop-up style
- ❌ AOL's color orange specifically
- ❌ Any AOL copyrighted phrase

---

*Last updated: Build start*