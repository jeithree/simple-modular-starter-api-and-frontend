# Simple Modular Starter: API + Frontend

A full-stack starter with a TypeScript Express API and a Next.js frontend. It includes session-based authentication, profile and session management, an admin user-management area, MySQL via Prisma, and Redis-backed sessions.

## Tech stack

- **API:** Express, TypeScript, Prisma, MySQL, Redis, Zod, Pino, and OpenAPI/Swagger
- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, React Hook Form, Zod, and SWR

## Project layout

```text
.
├── api/        Express API, Prisma schema, migrations, and tests
├── frontend/   Next.js application
└── package.json  Root scripts for working with both applications
```

See the [API README](api/README.md) for backend setup and testing.

## Prerequisites

- Node.js 24 (tested with 24.11.1)
- A MySQL database
- Redis 6.2 or later for sessions, rate limits, reset links and BullMQ
- SMTP credentials for the email worker

## Getting started

1. Install the root dependencies:

   ```bash
   npm install
   ```

2. Install dependencies for each application:

   ```bash
   npm --prefix api install
   npm --prefix frontend install
   ```

3. Create local environment files from the examples:

   ```bash
   Copy-Item api/.env.example api/.env.local
   Copy-Item frontend/.env.example frontend/.env.local
   ```

   On macOS or Linux, use `cp` instead of `Copy-Item`.

4. Configure `api/.env.local` with your MySQL connection, Redis settings, session secret, site URL, SMTP settings, and initial admin credentials. Keep `frontend/.env.local` pointed at the API:

   ```env
   NEXT_PUBLIC_API_URL=http://localhost:5000
   ```

5. Apply the database migrations:

   ```bash
   Set-Location api
   npx dotenv -e .env.local -- prisma migrate deploy
   npx prisma generate
   Set-Location ..
   ```

6. Start the API, email worker and frontend:

   ```bash
   npm run dev
   ```

   The frontend runs at http://localhost:3000 and the API at http://localhost:5000.

## Root commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start API, email worker and frontend together |
| `npm run dev:worker` | Start only the recovery email worker |
| `npm run dev:api` | Start only the API |
| `npm run dev:frontend` | Start only the frontend |
| `npm run type-check` | Type-check both applications |
| `npm run lint` | Lint the frontend |
| `npm run build` | Build the frontend |

## API documentation and tests

When the API runs in development or test mode, Swagger UI is available at `/docs` on the API URL (for example, `http://localhost:5000/docs`).

Run `npm --prefix api run test:unit` for isolated tests without a database reset.

Run the full API test suite only against a disposable test database.

```bash
npm --prefix api test
```

This resets and migrates the test database configured by `api/.env.test`; make sure that file points to a database that is safe to reset.

## Included functionality

- Registration with email confirmation, login, logout and session checking
- Separate email and password forms in Profile, plus individual device sign-out
- User profile updates and active-session management
- Admin user search, editing, activation, and deactivation
- Request validation, rate limiting, CORS/security middleware, and structured logging

## Configure the new features

- Set `NEXT_PUBLIC_SITE_NAME` in `frontend/.env.local` and edit the description in `frontend/src/lib/site.ts`. The public layout checks the session to show the correct navigation and profile photo.
- The API requires `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `MAIL_FROM` at startup. Set them in `api/.env.local` for development and `api/.env` or the environment for production. Use the original credentials without URL encoding. Port 465 uses implicit TLS and other ports require STARTTLS. Development also trusts the system certificate store. Set `SITE_URL` to the public frontend origin. Use HTTPS in production.
- New registrations must confirm their address before login. The verification email opens `/verify-email`. Click **Confirm email** within 30 minutes. To resend, try logging in with the registered credentials. Existing accounts and the initial admin retain access.
- Regular users can request an address change from **Profile → Change email** with their current password. Only the latest request can be confirmed. The old email remains active until confirmation, then all devices are signed out. Admins retain their existing ability to edit user addresses directly.
- **Profile → Active sessions** lists browser sessions by approximate browser, platform and sign-in time. Sign out any other session individually, use the regular logout for the current one or sign out everywhere.
- Open `/forgot-password` to request a link. Links expire in 15 minutes and become invalid after an account update. Successful recovery revokes all sessions. The API queues email in Redis. Run the worker alongside the API. A 202 response means the request was accepted.
- To change a password while signed in, provide the current password and the new password. Other devices are signed out. New passwords are limited to 72 UTF-8 bytes.
- In the dashboard profile, choose a JPEG, PNG or WebP up to 2 MB and 16 megapixels. The API replaces the previous photo with a 256 x 256 WebP. Set `R2_ENDPOINT` (https://<account-id>.r2.cloudflarestorage.com), `R2_BUCKET_NAME`, `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` in `api/.env.local`. Use a private Cloudflare R2 bucket with object read/write permissions. The API reads and replaces one object per user under `avatars/`. Without configuration the avatar endpoints return 503. Existing local photos must be uploaded again or copied to the matching R2 keys. Keep the frontend's `/api` rewrite or route that path to the same API with session cookies.
- Admins can search, filter and sort users at `/dashboard/admin`. The new `GET /api/v1/admin/users/list` returns pages of 20. The existing search endpoint remains available.

Use separate MySQL databases and Redis instances for development and tests.

## Production

Apply the session version and email verification migrations before starting the updated API and worker.
