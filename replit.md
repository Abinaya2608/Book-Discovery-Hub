# BookDiscovery Workspace

## Overview

Full-stack AI-powered book discovery platform. Connects readers and bookstores while using AI to solve the problem of finding the next great book.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **Frontend**: React + Vite (Tailwind CSS, ShadCN UI, Wouter routing, Zustand auth)
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **AI**: OpenAI via Replit AI Integrations (gpt-5.2)
- **Auth**: JWT + bcryptjs
- **Maps**: React Leaflet
- **Charts**: Recharts
- **Build**: esbuild (CJS bundle)

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (port 8080, served at /api)
│   └── bookdiscovery/      # React Vite frontend (port 25104, served at /)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas from OpenAPI
│   ├── db/                 # Drizzle ORM schema + DB connection
│   ├── integrations-openai-ai-server/  # OpenAI server-side client
│   └── integrations-openai-ai-react/   # OpenAI React hooks
├── scripts/                # Utility scripts
├── pnpm-workspace.yaml
├── tsconfig.base.json
├── tsconfig.json
└── package.json
```

## User Roles

- **Reader**: discover books, write reviews, follow users, AI recommendations, reading lists
- **Bookstore**: manage profile, inventory, view AI analytics dashboard
- **Admin**: moderate reviews, manage users/bookstores

## Frontend Pages

- `/` — Home feed (trending books, community reviews, AI sections)
- `/search` — Book search with AI semantic mode
- `/books/:id` — Book detail with reviews, bookstore availability map
- `/books/:id/review` — Write/edit review
- `/recommendations` — AI recommendations (For You, Trending, Because You Liked X)
- `/chat` — BookGuide AI assistant chatbot
- `/reading-lists` — Reading list management
- `/profile/:id` — User profile
- `/bookstores` — Bookstore locator with Leaflet map
- `/bookstores/:id` — Bookstore detail + inventory
- `/bookstore-dashboard` — Bookstore analytics dashboard
- `/admin` — Admin panel
- `/login`, `/register` — Auth pages

## API Routes

All under `/api/`:
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login
- `GET /api/auth/me` - Current user
- `PUT /api/auth/profile` - Update profile
- `GET /api/books` - List books (search, genre, sort)
- `POST /api/books` - Create book (admin)
- `GET /api/books/:id` - Book details + nearby availability
- `GET /api/books/trending` - Trending books
- `POST /api/reviews` - Create review (triggers AI analysis)
- `GET /api/reviews/:bookId` - Reviews for a book
- `POST /api/reviews/:id/like` - Like/unlike review
- `GET/POST /api/reviews/:id/comments` - Comments
- `GET /api/bookstores` - List bookstores
- `POST /api/bookstores` - Create bookstore
- `GET/PUT /api/bookstores/:id` - Bookstore detail/update
- `GET/POST /api/bookstores/:id/inventory` - Inventory management
- `GET /api/bookstores/:id/analytics` - AI analytics (bookstore owners only)
- `GET /api/users/:id` - User profile
- `POST /api/users/:id/follow` - Follow/unfollow
- `GET /api/reading-lists` - User's reading lists
- `POST /api/reading-lists` - Create list
- `GET /api/notifications` - Notifications
- `POST /api/ai/search` - Semantic book search
- `GET /api/ai/recommendations` - AI recommendations
- `GET /api/ai/taste-profile` - User taste profile
- `POST /api/ai/chat` - BookGuide chat
- `GET /api/admin/users` - Admin user management
- `GET /api/admin/reviews` - Admin review moderation

## AI Features

- **Semantic Search**: Natural language book queries using OpenAI keyword extraction
- **Taste Profiling**: Genre preference analysis from reading/review history
- **Recommendations**: Collaborative + content-based filtering
- **Review Analysis**: Auto-generated summaries, pros/cons, sentiment scores via OpenAI
- **BookGuide Chatbot**: Conversational book assistant powered by gpt-5.2
- **Bookstore Analytics**: Demand prediction and trend detection

## Auth

- JWT tokens stored in localStorage as `bookdiscovery_token`
- Global fetch interceptor injects Bearer token on all API calls
- Role-based route protection (reader/bookstore/admin)

## Database Schema Tables

- `users` - User accounts with roles
- `books` - Book catalog with genres/tags
- `reviews` - Book reviews with AI analysis fields
- `comments` - Comments on reviews
- `likes` - Review likes
- `followers` - User follow relationships
- `bookstores` - Bookstore profiles with coordinates
- `inventory` - Bookstore book inventory
- `reading_lists` + `reading_list_books` - User reading lists
- `notifications` - In-app notifications

## Running Locally

```bash
pnpm install
# Set DATABASE_URL, AI_INTEGRATIONS_OPENAI_BASE_URL, AI_INTEGRATIONS_OPENAI_API_KEY
pnpm --filter @workspace/db run push
pnpm --filter @workspace/api-server run dev
pnpm --filter @workspace/bookdiscovery run dev
```
