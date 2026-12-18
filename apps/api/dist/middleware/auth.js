import { and, eq } from "drizzle-orm";
import { db } from "../lib/db.js";
import { memberships, users } from "../db/schema.js";
import { AppError } from "../lib/errors.js";
export async function requireTenantAuth(req, _res, next) {
    const userId = req.header("x-user-id")?.trim();
    const businessId = req.header("x-business-id")?.trim();
    if (!userId) {
        return next(new AppError(401, "UNAUTHENTICATED", "Authentication required"));
    }
    if (!businessId) {
        return next(new AppError(400, "MISSING_TENANT", "Active business context (x-business-id) is required"));
    }
    const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
    if (!user) {
        return next(new AppError(401, "INVALID_USER", "User account not found"));
    }
    const [membership] = await db
        .select()
        .from(memberships)
        .where(and(eq(memberships.userId, userId), eq(memberships.businessId, businessId)))
        .limit(1);
    if (!membership || (membership.role !== "owner" && membership.role !== "staff")) {
        return next(new AppError(403, "FORBIDDEN_TENANT", "No active membership for this business"));
    }
    req.auth = {
        userId: user.id,
        email: user.email,
        name: user.name,
        businessId: membership.businessId,
        role: membership.role,
    };
    return next();
}
export function requireRole(...allowedRoles) {
    return (req, _res, next) => {
        if (!req.auth) {
            return next(new AppError(401, "UNAUTHENTICATED", "Authentication required"));
        }
        if (!allowedRoles.includes(req.auth.role)) {
            return next(new AppError(403, "FORBIDDEN_ROLE", "Insufficient permissions for this action"));
        }
        return next();
    };
}
