import "dotenv/config";
import express from "express";
import cors from "cors";
import { z } from "zod";
import { pool } from "./lib/db.js";
import { redis } from "./lib/redis.js";
import { AppError } from "./lib/errors.js";
import v1Router from "./routes/v1.js";
const app = express();
const port = Number(process.env.PORT || 4000);
app.use(cors({ origin: process.env.WEB_ORIGIN || "http://localhost:3000", credentials: true }));
app.use(express.json());
app.get("/health", async (_req, res) => {
    await pool.query("SELECT 1");
    const pong = await redis.ping();
    res.json({ ok: true, service: "bookwell-api", db: "connected", redis: pong });
});
app.get("/docs", (_req, res) => {
    res.json({
        openapi: "3.0.3",
        info: { title: "Bookwell API", version: "0.1.0" },
        paths: {
            "/health": { get: { summary: "DB and Redis health check" } },
            "/api/v1/businesses": { post: { summary: "Create business and owner membership" } },
            "/api/v1/businesses/me": { get: { summary: "Current tenant info and user role" } },
            "/api/v1/services": {
                get: { summary: "List tenant services" },
                post: { summary: "Create service (owner only)" },
            },
            "/api/v1/services/{id}": { patch: { summary: "Update tenant-scoped service (owner only)" } },
            "/api/v1/working-hours": {
                get: { summary: "Get tenant working hours" },
                put: { summary: "Replace tenant working hours (owner only)" },
            },
            "/api/v1/time-off": {
                get: { summary: "List tenant time off" },
                post: { summary: "Create time off (owner only)" },
            },
            "/api/v1/public/{slug}/info": { get: { summary: "Public business info and active services" } },
        },
    });
});
app.use("/api/v1", v1Router);
app.use((err, _req, res, _next) => {
    if (err instanceof AppError) {
        return res.status(err.statusCode).json({
            error: {
                code: err.code,
                message: err.message,
                fieldErrors: err.fieldErrors,
            },
        });
    }
    if (err instanceof z.ZodError) {
        return res.status(400).json({
            error: {
                code: "VALIDATION_ERROR",
                message: "Invalid request payload",
                fieldErrors: err.flatten().fieldErrors,
            },
        });
    }
    const message = err instanceof Error ? err.message : "Internal server error";
    return res.status(500).json({
        error: {
            code: "INTERNAL_ERROR",
            message,
            fieldErrors: {},
        },
    });
});
app.listen(port, () => {
    console.log(`Bookwell API listening on http://localhost:${port}`);
});
