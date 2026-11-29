# QUIZMANAGER

QUIZMANAGER is a full-stack quiz application with authentication, server-validated scoring, MongoDB persistence, analytics, quiz history, and responsive premium UI.

## Requirements

- Node.js 20 or newer
- npm
- A MongoDB Atlas cluster or local MongoDB instance

## Setup

1. Copy environment examples:
   - `cp backend/.env.example backend/.env`
2. Set `MONGODB_URI` to a MongoDB URI for the `quizmanager_db` database.
3. Set `JWT_SECRET` to a strong random value.
4. Install dependencies:
   - `npm install`
5. Seed 240 questions:
   - `npm run seed`
6. Start the app:
   - `npm run dev`

Frontend: http://localhost:5173  
API: http://localhost:5000

## Commands

- `npm run dev` - Run frontend and backend together
- `npm run build` - Build both applications
- `npm run seed` - Seed 24 quizzes containing 240 questions
- `npm run lint` - Run frontend lint
- `npm run test` - Run backend tests

## Environment

Backend settings are read from `backend/.env`:

```text
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/quizmanager_db
JWT_SECRET=replace_with_a_long_random_secret
FRONTEND_URL=http://localhost:5173
```

Never commit real credentials or JWT secrets.

## Production deployment

- Deploy `frontend/` to Vercel. Its rewrites proxy `/api/*` to `https://quizmanager.onrender.com/api/*` and send client-side routes to `index.html`.
- If the backend host changes, update the API rewrite in `frontend/vercel.json`.
- Set the backend's `NODE_ENV=production`, `MONGODB_URI`, and `JWT_SECRET` in Render. Set `FRONTEND_URL=https://quizmanager.vercel.app` if calling the backend directly from the frontend.
- Redeploy the frontend after changing its rewrite and the backend after changing its environment variables.

## Features

- HTTP-only JWT cookie authentication
- Registration and login validation
- 8 categories × 3 difficulties × 10 questions
- 15-minute quiz timer and answer navigation
- Backend-only scoring and server-side attempt tracking
- Results review with explanations
- Personal analytics and quiz history
- Pagination and history filters
- MongoDB Atlas integration
