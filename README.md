# SPARS (v1)


## Prereqs
- Node.js 20+
- Docker Desktop (for PostgreSQL) or a local Postgres 15 instance

## Quick start (server)
1. Start Postgres:

```bash
docker compose up -d
```

2. Configure env:
- Copy `server/.env.example` → `server/.env`
- Update `DATABASE_URL` if needed

3. Install + migrate + seed:

```bash
cd server
npm install
npm run prisma:generate
npx prisma db execute --schema prisma/schema.prisma --file prisma/setup.sql
npx prisma db push
npm run seed
```

4. Run API:

```bash
npm run dev
```

Health check: `GET /health`

## Auth endpoints
- `POST /api/v1/auth/login` → `{ accessToken }` + sets `refreshToken` cookie
- `POST /api/v1/auth/refresh` → `{ accessToken }` + rotates cookie
- `POST /api/v1/auth/logout`
- `GET /api/v1/auth/me`

Default seeded admin:
- Email: `admin@spars.local`
- Password: `Admin@1234`

