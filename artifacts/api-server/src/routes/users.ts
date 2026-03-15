import { Router } from "express";
import { db, usersTable, reviewsTable, followersTable, notificationsTable } from "@workspace/db";
import { eq, sql, and, desc } from "drizzle-orm";
import { requireAuth, optionalAuth, AuthRequest } from "../lib/auth.js";

const router = Router();

router.get("/:id", optionalAuth, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, id)).limit(1);
  if (!user) { res.status(404).json({ error: "User not found" }); return; }

  const [[{ reviewCount }], [{ followerCount }], [{ followingCount }]] = await Promise.all([
    db.select({ reviewCount: sql<number>`count(*)` }).from(reviewsTable).where(eq(reviewsTable.userId, id)),
    db.select({ followerCount: sql<number>`count(*)` }).from(followersTable).where(eq(followersTable.followingId, id)),
    db.select({ followingCount: sql<number>`count(*)` }).from(followersTable).where(eq(followersTable.followerId, id)),
  ]);

  let isFollowing = false;
  if (req.user) {
    const [follow] = await db.select().from(followersTable).where(and(eq(followersTable.followerId, req.user.userId), eq(followersTable.followingId, id))).limit(1);
    isFollowing = !!follow;
  }

  res.json({
    id: user.id,
    name: user.name,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    favoriteGenres: user.favoriteGenres,
    reviewCount: Number(reviewCount),
    followerCount: Number(followerCount),
    followingCount: Number(followingCount),
    isFollowing,
    createdAt: user.createdAt,
  });
});

router.post("/:id/follow", requireAuth, async (req: AuthRequest, res) => {
  const targetId = Number(req.params.id);
  const followerId = req.user!.userId;
  if (targetId === followerId) { res.status(400).json({ error: "Cannot follow yourself" }); return; }

  const [existing] = await db.select().from(followersTable).where(and(eq(followersTable.followerId, followerId), eq(followersTable.followingId, targetId))).limit(1);

  if (existing) {
    await db.delete(followersTable).where(eq(followersTable.id, existing.id));
    const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(followersTable).where(eq(followersTable.followingId, targetId));
    res.json({ following: false, followerCount: Number(count) });
  } else {
    await db.insert(followersTable).values({ followerId, followingId: targetId });
    const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(followersTable).where(eq(followersTable.followingId, targetId));

    const [follower] = await db.select({ name: usersTable.name }).from(usersTable).where(eq(usersTable.id, followerId)).limit(1);
    await db.insert(notificationsTable).values({
      userId: targetId,
      type: "follow",
      title: "New follower",
      message: `${follower?.name ?? "Someone"} started following you`,
      link: `/profile/${followerId}`,
    }).catch(() => {});

    res.json({ following: true, followerCount: Number(count) });
  }
});

router.get("/:id/reviews", async (req, res) => {
  const id = Number(req.params.id);
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = 10;
  const offset = (page - 1) * limit;

  const [reviews, [{ count }]] = await Promise.all([
    db.select().from(reviewsTable).where(eq(reviewsTable.userId, id)).orderBy(desc(reviewsTable.createdAt)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(reviewsTable).where(eq(reviewsTable.userId, id)),
  ]);

  const formatted = await Promise.all(reviews.map(async (rev) => {
    const [u] = await db.select({ name: usersTable.name, avatarUrl: usersTable.avatarUrl }).from(usersTable).where(eq(usersTable.id, rev.userId)).limit(1);
    return { ...rev, userName: u?.name ?? "", userAvatarUrl: u?.avatarUrl ?? null, isLikedByUser: false };
  }));

  res.json({ reviews: formatted, total: Number(count), page, totalPages: Math.ceil(Number(count) / limit) });
});

export default router;
