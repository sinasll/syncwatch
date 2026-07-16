# SyncWatch • Production-Ready Watch Party App

A premium, fully-featured, real-time watch party web application built with Next.js 16 + Appwrite. Designed to be stable, efficient, mobile-first, and deployment-ready from day one.

## ✨ Features

- **Instant room creation** with 6-character shareable codes
- **Real-time synchronization** via Appwrite Realtime (no polling)
- **Host controls** + optional co-host permissions
- **Chat** with live updates
- **Supports YouTube, Vimeo, direct video links, and embeds**
- **Perfect reconnect & recovery** — new joiners instantly catch up
- **Fully responsive** on all devices, including mobile
- **Guest access** — no account required for viewers
- **Efficient database usage** — only writes on actual state changes
- **Production-grade error handling** and UX polish

## 🛠 Tech Stack

- **Frontend**: Next.js 16 (App Router), TypeScript, Tailwind, React Player, Framer Motion, Sonner
- **Backend**: Appwrite (Database + Realtime + Auth)
- **Design**: Premium dark theme, mobile-first

## 🚀 Quick Start

### 1. Setup Appwrite (Free Tier)

1. Go to [cloud.appwrite.io](https://cloud.appwrite.io) and create a project
2. Create a **Database**
3. Create two collections:

#### Rooms Collection
- ID: `rooms`
- Attributes:
  - `code` — String (required, unique)
  - `hostId` — String
  - `hostName` — String
  - `coHostIds` — String (array)
  - `mediaUrl` — String
  - `mediaType` — String
  - `playbackState` — String (`playing` | `paused`)
  - `currentTime` — Float
  - `lastSync` — DateTime
  - `members` — String (JSON string)
  - `createdAt` — DateTime
  - `updatedAt` — DateTime

#### Chat Collection
- ID: `chat`
- Attributes:
  - `roomCode` — String
  - `userId` — String
  - `username` — String
  - `message` — String
  - `timestamp` — DateTime

4. Add **Realtime** permissions (read + write) to both collections
5. Copy your Project ID and Database ID

### 2. Configure Environment

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in your Appwrite credentials.

### 3. Run locally

```bash
npm install
npm run dev
```

## 📱 Usage

1. Visit the app
2. Click **"Start a watch party"** (host)
3. Paste a YouTube link or embeddable media
4. Share the room code or link
5. Friends join using the code

Everything stays perfectly in sync.

## 🧠 Design Philosophy

- **Minimal writes** — Only writes to DB on playback changes, member joins, and chat
- **Client-side state** + Appwrite Realtime = near-zero latency
- **No polling** — 100% subscription based
- **Mobile-first** — Works great on phones without zooming
- **Robust** — Handles disconnects, new joiners, and state reconciliation

## Deployment

This app is **Vercel-ready**.

```bash
npm run build
```

Deploy to Vercel and add the same environment variables.

## Production Notes

- Use a custom domain for better branding
- Consider Appwrite Functions for room cleanup (optional, not required)
- The app stays within free-tier limits even with hundreds of users

---

Built with ❤️ for beautiful shared viewing experiences.