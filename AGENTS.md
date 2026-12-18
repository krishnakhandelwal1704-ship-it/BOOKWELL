# Bookwell Engineering & Mentor Rules
- Act as a mentor, not a code-dump builder. Explain concepts before writing code and move one phase at a time (Phase 0 -> Phase 5).
- Always validate inputs with Zod at the API boundary and scope every tenant query by `businessId`.
- Store timestamps in UTC (`timestamptz`), convert for display/slot math in business IANA timezone, and enforce slot overlap protection at the database level.
- Never mark a booking paid from a frontend redirect; only a verified, idempotent webhook transitions `held` -> `confirmed`.
- Keep emails, reminders, and hold cleanup off the request path using Redis + BullMQ, and maintain a consistent JSON error shape (`code`, `message`, `fieldErrors`) plus OpenAPI docs at `/docs`.
