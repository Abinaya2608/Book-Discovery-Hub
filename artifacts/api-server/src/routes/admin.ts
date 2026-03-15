import { Router } from "express";
import { db, usersTable, reviewsTable, bookstoresTable } from "@workspace/db";
import { eq, ilike, or, desc, sql } from "drizzle-orm";
import { requireAuth, requireRole, AuthRequest } from "../lib/auth.js";
import { AdminUpdateUserBody as AdminUpdateUserBodySchema } from "@workspace/api-zod";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.get("/users", async (req: AuthRequest, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = 20;
  const offset = (page - 1) * limit;
  const search = req.query.search as string | undefined;

  const where = search
    ? or(ilike(usersTable.name, `%${search}%`), ilike(usersTable.email, `%${search}%`))
    : undefined;

  const [users, [{ count }]] = await Promise.all([
    db.select({
      id: usersTable.id,
      name: usersTable.name,
      email: usersTable.email,
      role: usersTable.role,
      bio: usersTable.bio,
      avatarUrl: usersTable.avatarUrl,
      favoriteGenres: usersTable.favoriteGenres,
      isBanned: usersTable.isBanned,
      createdAt: usersTable.createdAt,
    }).from(usersTable).where(where).orderBy(desc(usersTable.createdAt)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(usersTable).where(where),
  ]);

  res.json({ users, total: Number(count), page, totalPages: Math.ceil(Number(count) / limit) });
});

router.put("/users/:id", async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const body = AdminUpdateUserBodySchema.parse(req.body);
    const [user] = await db.update(usersTable).set({
      ...(body.isBanned !== undefined ? { isBanned: body.isBanned } : {}),
      ...(body.role !== undefined ? { role: body.role as "reader" | "bookstore" | "admin" } : {}),
      updatedAt: new Date(),
    }).where(eq(usersTable.id, id)).returning();
    res.json({
      id: user.id, name: user.name, email: user.email, role: user.role,
      bio: user.bio, avatarUrl: user.avatarUrl, favoriteGenres: user.favoriteGenres,
      isBanned: user.isBanned, createdAt: user.createdAt,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update user";
    res.status(400).json({ error: msg });
  }
});

router.get("/reviews", async (_req, res) => {
  const page = Math.max(1, Number(_req.query.page) || 1);
  const limit = 20;
  const offset = (page - 1) * limit;

  const [reviews, [{ count }]] = await Promise.all([
    db.select().from(reviewsTable).orderBy(desc(reviewsTable.createdAt)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(reviewsTable),
  ]);

  const formatted = reviews.map(rev => ({
    ...rev,
    userName: "User #" + rev.userId,
    userAvatarUrl: null,
    isLikedByUser: false,
  }));

  res.json({ reviews: formatted, total: Number(count), page, totalPages: Math.ceil(Number(count) / limit) });
});

router.delete("/reviews/:id", async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  await db.delete(reviewsTable).where(eq(reviewsTable.id, id));
  res.json({ success: true, message: "Review deleted" });
});

router.get("/bookstores", async (_req, res) => {
  const [bookstores, [{ count }]] = await Promise.all([
    db.select().from(bookstoresTable).orderBy(desc(bookstoresTable.createdAt)).limit(50),
    db.select({ count: sql<number>`count(*)` }).from(bookstoresTable),
  ]);
  res.json({ bookstores, total: Number(count), page: 1, totalPages: 1 });
});

export default router;
