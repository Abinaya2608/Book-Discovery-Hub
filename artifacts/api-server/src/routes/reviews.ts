import { Router } from "express";
import { db, reviewsTable, usersTable, booksTable, likesTable, commentsTable, notificationsTable } from "@workspace/db";
import { eq, desc, sql, and } from "drizzle-orm";
import { requireAuth, optionalAuth, AuthRequest } from "../lib/auth.js";
import { CreateReviewBody as CreateReviewBodySchema, UpdateReviewBody as UpdateReviewBodySchema, AddReviewCommentBody as CreateCommentBodySchema } from "@workspace/api-zod";
import { analyzeReview } from "../lib/ai.js";

const router = Router();

async function formatReview(rev: typeof reviewsTable.$inferSelect, userId?: number) {
  const [reviewer] = await db.select({ name: usersTable.name, avatarUrl: usersTable.avatarUrl }).from(usersTable).where(eq(usersTable.id, rev.userId)).limit(1);
  let isLikedByUser = false;
  if (userId) {
    const [like] = await db.select().from(likesTable).where(and(eq(likesTable.userId, userId), eq(likesTable.reviewId, rev.id))).limit(1);
    isLikedByUser = !!like;
  }
  return {
    ...rev,
    userName: reviewer?.name ?? "Unknown",
    userAvatarUrl: reviewer?.avatarUrl ?? null,
    isLikedByUser,
  };
}

router.post("/", requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = CreateReviewBodySchema.parse(req.body);
    const existingReview = await db.select().from(reviewsTable).where(and(eq(reviewsTable.bookId, body.bookId), eq(reviewsTable.userId, req.user!.userId))).limit(1);
    if (existingReview.length > 0) {
      res.status(400).json({ error: "You already reviewed this book" });
      return;
    }

    const [review] = await db.insert(reviewsTable).values({
      bookId: body.bookId,
      userId: req.user!.userId,
      rating: body.rating,
      content: body.content,
    }).returning();

    await db.update(booksTable).set({
      reviewCount: sql`${booksTable.reviewCount} + 1`,
      trendingScore: sql`${booksTable.trendingScore} + 5`,
      updatedAt: new Date(),
    }).where(eq(booksTable.id, body.bookId));

    const recalc = await db.select({ avg: sql<number>`avg(rating)` }).from(reviewsTable).where(eq(reviewsTable.bookId, body.bookId));
    if (recalc[0]) {
      await db.update(booksTable).set({ averageRating: Number(recalc[0].avg) }).where(eq(booksTable.id, body.bookId));
    }

    // AI analysis in background
    analyzeReview(review.id, review.content, review.rating).catch(console.error);

    const formatted = await formatReview(review, req.user!.userId);
    res.status(201).json(formatted);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to create review";
    res.status(400).json({ error: msg });
  }
});

router.get("/:bookId", optionalAuth, async (req: AuthRequest, res) => {
  const bookId = Number(req.params.bookId);
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 10);
  const offset = (page - 1) * limit;

  const [reviews, [{ count }]] = await Promise.all([
    db.select().from(reviewsTable).where(eq(reviewsTable.bookId, bookId)).orderBy(desc(reviewsTable.createdAt)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(reviewsTable).where(eq(reviewsTable.bookId, bookId)),
  ]);

  const formatted = await Promise.all(reviews.map(r => formatReview(r, req.user?.userId)));

  res.json({ reviews: formatted, total: Number(count), page, totalPages: Math.ceil(Number(count) / limit) });
});

router.put("/:id", requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const body = UpdateReviewBodySchema.parse(req.body);
    const [existing] = await db.select().from(reviewsTable).where(eq(reviewsTable.id, id)).limit(1);
    if (!existing) { res.status(404).json({ error: "Review not found" }); return; }
    if (existing.userId !== req.user!.userId) { res.status(403).json({ error: "Forbidden" }); return; }

    const [review] = await db.update(reviewsTable).set({
      ...(body.rating !== undefined ? { rating: body.rating } : {}),
      ...(body.content !== undefined ? { content: body.content } : {}),
      updatedAt: new Date(),
    }).where(eq(reviewsTable.id, id)).returning();

    const recalc = await db.select({ avg: sql<number>`avg(rating)` }).from(reviewsTable).where(eq(reviewsTable.bookId, existing.bookId));
    if (recalc[0]) {
      await db.update(booksTable).set({ averageRating: Number(recalc[0].avg) }).where(eq(booksTable.id, existing.bookId));
    }

    const formatted = await formatReview(review, req.user!.userId);
    res.json(formatted);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update review";
    res.status(400).json({ error: msg });
  }
});

router.delete("/:id", requireAuth, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const [existing] = await db.select().from(reviewsTable).where(eq(reviewsTable.id, id)).limit(1);
  if (!existing) { res.status(404).json({ error: "Review not found" }); return; }
  if (existing.userId !== req.user!.userId && req.user!.role !== "admin") {
    res.status(403).json({ error: "Forbidden" }); return;
  }
  await db.delete(reviewsTable).where(eq(reviewsTable.id, id));
  await db.update(booksTable).set({
    reviewCount: sql`greatest(${booksTable.reviewCount} - 1, 0)`,
    updatedAt: new Date(),
  }).where(eq(booksTable.id, existing.bookId));

  const recalc = await db.select({ avg: sql<number>`avg(rating)` }).from(reviewsTable).where(eq(reviewsTable.bookId, existing.bookId));
  await db.update(booksTable).set({ averageRating: Number(recalc[0]?.avg ?? 0) }).where(eq(booksTable.id, existing.bookId));

  res.json({ success: true, message: "Review deleted" });
});

router.post("/:id/like", requireAuth, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const userId = req.user!.userId;

  const [existing] = await db.select().from(likesTable).where(and(eq(likesTable.userId, userId), eq(likesTable.reviewId, id))).limit(1);

  if (existing) {
    await db.delete(likesTable).where(eq(likesTable.id, existing.id));
    await db.update(reviewsTable).set({ likeCount: sql`greatest(${reviewsTable.likeCount} - 1, 0)` }).where(eq(reviewsTable.id, id));
    const [rev] = await db.select({ likeCount: reviewsTable.likeCount }).from(reviewsTable).where(eq(reviewsTable.id, id)).limit(1);
    res.json({ liked: false, likeCount: rev?.likeCount ?? 0 });
  } else {
    await db.insert(likesTable).values({ userId, reviewId: id });
    await db.update(reviewsTable).set({ likeCount: sql`${reviewsTable.likeCount} + 1` }).where(eq(reviewsTable.id, id));
    const [rev] = await db.select({ likeCount: reviewsTable.likeCount, userId: reviewsTable.userId }).from(reviewsTable).where(eq(reviewsTable.id, id)).limit(1);

    if (rev && rev.userId !== userId) {
      await db.insert(notificationsTable).values({
        userId: rev.userId,
        type: "like",
        title: "Someone liked your review",
        message: "Your review received a like!",
        link: `/reviews/${id}`,
      }).catch(() => {});
    }
    res.json({ liked: true, likeCount: rev?.likeCount ?? 0 });
  }
});

router.get("/:id/comments", async (req, res) => {
  const id = Number(req.params.id);
  const comments = await db
    .select({
      id: commentsTable.id,
      reviewId: commentsTable.reviewId,
      userId: commentsTable.userId,
      content: commentsTable.content,
      createdAt: commentsTable.createdAt,
      userName: usersTable.name,
      userAvatarUrl: usersTable.avatarUrl,
    })
    .from(commentsTable)
    .innerJoin(usersTable, eq(commentsTable.userId, usersTable.id))
    .where(eq(commentsTable.reviewId, id))
    .orderBy(commentsTable.createdAt);

  res.json({ comments });
});

router.post("/:id/comments", requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const body = CreateCommentBodySchema.parse(req.body);
    const [comment] = await db.insert(commentsTable).values({
      reviewId: id,
      userId: req.user!.userId,
      content: body.content,
    }).returning();

    await db.update(reviewsTable).set({ commentCount: sql`${reviewsTable.commentCount} + 1` }).where(eq(reviewsTable.id, id));

    const [rev] = await db.select({ userId: reviewsTable.userId }).from(reviewsTable).where(eq(reviewsTable.id, id)).limit(1);
    if (rev && rev.userId !== req.user!.userId) {
      await db.insert(notificationsTable).values({
        userId: rev.userId,
        type: "comment",
        title: "New comment on your review",
        message: `Someone commented: "${body.content.slice(0, 60)}"`,
        link: `/reviews/${id}`,
      }).catch(() => {});
    }

    const [u] = await db.select({ name: usersTable.name, avatarUrl: usersTable.avatarUrl }).from(usersTable).where(eq(usersTable.id, req.user!.userId)).limit(1);
    res.status(201).json({ ...comment, userName: u?.name ?? "", userAvatarUrl: u?.avatarUrl ?? null });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to add comment";
    res.status(400).json({ error: msg });
  }
});

export default router;
