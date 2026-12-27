# Study With Me

> **Focus Together. Grow Together.**

A production-quality virtual study and productivity platform built with React, Vite, Tailwind CSS, Node.js, Express, MongoDB Atlas, and Socket.IO.

## Main Features

- **Authentication & Security**: JWT access tokens, rotating HTTP-only refresh tokens with reuse detection, bcrypt password hashing, and password reset tokens.
- **Focus Timer Engine**: Pomodoro, Custom, Stopwatch, Short Break, and Long Break modes with server-authoritative timestamps, pause/resume, tab-inactive accuracy, and session history.
- **Virtual Study Rooms**: Public and private rooms, expiring invitation codes, password protection, owner/moderator permissions, live participant presence, server-synchronized shared timer, and real-time moderated chat.
- **Study Planner**: Subjects, tasks (priority, due dates, buckets, search), and daily/weekly study goals.
- **Analytics & Gamification**: Real MongoDB aggregations for study hours, streaks, subject distribution, XP/levels, achievements, opt-in leaderboard, friends, blocking, and notifications.

## Technology Stack

- **Frontend**: React 18, Vite, JavaScript ES Modules, Tailwind CSS, React Router, Zustand, TanStack Query, Framer Motion, Lucide React, Socket.IO Client
- **Backend**: Node.js, Express.js, MongoDB Atlas, Mongoose, Socket.IO, JWT, Zod, bcryptjs, Helmet, CORS, express-rate-limit
- **Testing**: Vitest, Supertest

## Local Development Setup

1. Copy `.env.example` to `.env` and configure `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL`, `VITE_API_URL`, and `VITE_SOCKET_URL`.
2. Install dependencies:
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```
3. Start development servers:
   ```bash
   # Terminal 1 (Backend)
   cd server && npm run dev

   # Terminal 2 (Frontend)
   cd client && npm run dev
   ```

## Testing

```bash
# Backend integration & Socket.IO tests (requires MONGODB_URI in .env)
cd server && npx vitest run --testTimeout=15000

# Frontend production build
cd client && npm run build
```

## Deployment

### Frontend (Vercel)
- Root directory: `client`
- Build command: `npm run build`
- Output directory: `dist`
- SPA rewrites are configured in `client/vercel.json`.
- Set `VITE_API_URL` and `VITE_SOCKET_URL` to your deployed backend URL.

### Backend (Render / Railway)
- Root directory: `server` (or use `render.yaml` at repo root)
- Build command: `npm install`
- Start command: `npm start`
- Health check: `/api/v1/health`
- Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, and `CLIENT_URL` (your Vercel URL).
