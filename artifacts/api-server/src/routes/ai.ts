import { Router } from "express";
import { optionalAuth, requireAuth, AuthRequest } from "../lib/auth.js";
import { semanticSearch, getRecommendations, generateTasteProfile, chatWithBookGuide } from "../lib/ai.js";
import { SemanticSearchBody as SemanticSearchBodySchema, ChatWithBookGuideBody as ChatBodySchema } from "@workspace/api-zod";
import { db, booksTable } from "@workspace/db";
import { desc } from "drizzle-orm";

const router = Router();

router.post("/search", async (req, res) => {
  try {
    const body = SemanticSearchBodySchema.parse(req.body);
    const books = await semanticSearch(body.query, body.limit ?? 10);
    res.json({ books, total: books.length, page: 1, totalPages: 1 });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Search failed";
    res.status(400).json({ error: msg });
  }
});

router.get("/recommendations", optionalAuth, async (req: AuthRequest, res) => {
  try {
    const userId = req.user?.userId;
    const trendingBooks = await db.select().from(booksTable).orderBy(desc(booksTable.trendingScore)).limit(8);
    const newestBooks = await db.select().from(booksTable).orderBy(desc(booksTable.createdAt)).limit(8);

    if (!userId) {
      return res.json({
        forYou: trendingBooks.slice(0, 6),
        trending: trendingBooks,
        becauseYouLiked: [],
        newReleases: newestBooks,
      });
    }

    const recs = await getRecommendations(userId);
    res.json(recs);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Recommendations failed";
    res.status(500).json({ error: msg });
  }
});

router.get("/taste-profile", requireAuth, async (req: AuthRequest, res) => {
  try {
    const profile = await generateTasteProfile(req.user!.userId);
    res.json(profile);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Profile generation failed";
    res.status(500).json({ error: msg });
  }
});

router.post("/chat", async (req, res) => {
  try {
    const body = ChatBodySchema.parse(req.body);
    const result = await chatWithBookGuide(
      body.message,
      body.conversationHistory ?? [],
      body.userId ?? undefined
    );
    res.json({ message: result.message, suggestions: result.books });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Chat failed";
    res.status(500).json({ error: msg });
  }
});

export default router;
