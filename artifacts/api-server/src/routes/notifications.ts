import { Router } from "express";
import { db, notificationsTable } from "@workspace/db";
import { eq, and, desc, sql } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../lib/auth.js";

const router = Router();

router.get("/", requireAuth, async (req: AuthRequest, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = 20;
  const offset = (page - 1) * limit;
  const unreadOnly = req.query.unreadOnly === "true";

  const where = unreadOnly
    ? and(eq(notificationsTable.userId, req.user!.userId), eq(notificationsTable.isRead, false))
    : eq(notificationsTable.userId, req.user!.userId);

  const [notifications, [{ count }], [{ unreadCount }]] = await Promise.all([
    db.select().from(notificationsTable).where(where).orderBy(desc(notificationsTable.createdAt)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(notificationsTable).where(where),
    db.select({ unreadCount: sql<number>`count(*)` }).from(notificationsTable).where(and(eq(notificationsTable.userId, req.user!.userId), eq(notificationsTable.isRead, false))),
  ]);

  res.json({
    notifications,
    unreadCount: Number(unreadCount),
    total: Number(count),
    page,
    totalPages: Math.ceil(Number(count) / limit),
  });
});

router.post("/read-all", requireAuth, async (req: AuthRequest, res) => {
  await db.update(notificationsTable).set({ isRead: true }).where(eq(notificationsTable.userId, req.user!.userId));
  res.json({ success: true, message: "All notifications marked as read" });
});

export default router;
