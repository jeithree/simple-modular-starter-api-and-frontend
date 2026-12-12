# Simple API Starter Template

A minimalist Express + Prisma API starter with essential features only.

## Features

- ✅ Express.js with TypeScript
- ✅ Prisma ORM
- ✅ Redis session store
- ✅ Basic authentication (register, login, logout)
- ✅ Health check endpoint
- ✅ Session management with express-session
- ✅ Password hashing with bcrypt
- ✅ Input validation with Zod
- ✅ Basic security (Helmet, CORS)
- ✅ Rate limiting on auth endpoints
- ✅ Error handling middleware
- ✅ Structured logging with Pino
- ✅ OpenAPI/Swagger documentation (dev & test only)
- ✅ Admin module (user search, update, deactivate/reactivate)

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env.local` and configure:

```bash
cp .env.example .env.local
```

Configure the following environment variables:

- `DATABASE_URL` - MySQL connection string
- `SMTP_HOST` / `SMTP_PORT` - SMTP hostname and port. Port 465 uses implicit TLS, other ports require STARTTLS.
- `SMTP_USER` / `SMTP_PASS` - Required credentials without URL encoding. Quote passwords containing special characters.
- `MAIL_FROM` - Required sender email address
- `REDIS_HOST` / `REDIS_PORT` - Redis connection settings
- `SESSION_SECRET` - Secret for signing session cookies
- `SITE_URL` - Frontend URL allowed by CORS (for example, `http://localhost:3000`)

3. Start Redis (required for sessions):

```bash
# Using Docker
docker run -d -p 6379:6379 redis:alpine

# Or install locally
```

4. Run Prisma migrations:

```bash
npx dotenv -e .env.local -- prisma migrate deploy
npx prisma generate
```

5. Start the development server:

```bash
npm run dev
```

6. In another terminal in `api/`, run `npm run dev:worker` for email verification and password recovery. The root `npm run dev` launches both processes and the frontend.

7. Swagger UI is available in test and development mode at

```bash
http://localhost:5000/docs/
```

## API Endpoints

### Health

- `GET /api/v1/health` - Check whether the API is healthy

### Auth

- `POST /api/v1/auth/register` - Register a new user
- `POST /api/v1/auth/login` - Login
- `POST /api/v1/auth/logout` - Logout
- `GET /api/v1/auth/session` - Get current session

### Users

- `GET /api/v1/users/me` - Get current user profile
- `PATCH /api/v1/users/` - Update current user profile
- `GET /api/v1/users/sessions` - List all active sessions
- `DELETE /api/v1/users/sessions` - Terminate all other sessions

### Admin

- `GET /api/v1/admin/users` - Search users
- `PATCH /api/v1/admin/users/:id` - Update a user
- `PATCH /api/v1/admin/users/:id/deactivate` - Deactivate a user
- `PATCH /api/v1/admin/users/:id/reactivate` - Reactivate a user

## Project Structure

```
src/
├── app/
│   ├── app.ts          # Express app setup
│   ├── init.ts         # App initialization
│   ├── routes.ts       # Top-level route registration
│   └── server.ts       # Server entry point
├── configs/            # Environment config (basics, cookies)
├── constants/          # Shared constants
├── helpers/            # Logger, password utilities
├── lib/                # AppError, apiResponse, memoryCache
├── middlewares/        # Auth, errorHandler, rateLimit, validation
├── modules/
│   ├── health/         # API health check
│   ├── auth/           # Register, login, logout, session
│   ├── user/           # Profile, sessions
│   └── admin/          # User management
├── openapi/            # OpenAPI schema registry and document builder
├── types/              # TypeScript types
├── prisma.ts           # Prisma client
└── redisClient.ts      # Redis client
```
