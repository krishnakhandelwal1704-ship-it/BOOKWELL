# Bookwell — Multi-Tenant Appointment Booking SaaS

Production-style full-stack appointment scheduling SaaS built as a TypeScript monorepo (`apps/web` + `apps/api`).

## Stack
- **Frontend (`apps/web`):** Next.js 16 (App Router), Tailwind CSS v4, TanStack Query, React Hook Form + Zod 4
- **Backend (`apps/api`):** Express 5, TypeScript, Drizzle ORM, PostgreSQL 16, Redis 7 + BullMQ
- **Auth & Payments:** Better Auth, Razorpay (test mode), Resend / Mailtrap

## Local Setup
1. Start Postgres (`5434`) and Redis (`6379`):
   \`\`\`bash
   docker compose up -d
   \`\`\`
2. Copy environment files:
   \`\`\`bash
   cp .env.example .env
   cp apps/api/.env.example apps/api/.env
   \`\`\`
3. Install dependencies and start servers:
   \`\`\`bash
   npm --prefix apps/api install && npm run dev:api
   npm --prefix apps/web install && npm run dev:web
   \`\`\`
# BOOKWELL
