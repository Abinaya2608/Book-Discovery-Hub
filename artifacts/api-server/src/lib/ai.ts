import OpenAI from "openai";
import { db, reviewsTable, booksTable, usersTable, reviewsTable as reviews } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const openai = new OpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

export async function analyzeReview(reviewId: number, content: string, rating: number): Promise<void> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 512,
      messages: [
        {
          role: "system",
          content: `You are a book review analyzer. Given a book review, extract a summary, list of pros, list of cons, and a sentiment score from -1 (very negative) to 1 (very positive). Respond in JSON format: {"summary": "...", "pros": ["..."], "cons": ["..."], "sentiment": 0.5}`,
        },
        {
          role: "user",
          content: `Rating: ${rating}/5\nReview: ${content}`,
        },
      ],
    });

    const text = response.choices[0]?.message?.content ?? "{}";
    const parsed = JSON.parse(text);

    await db.update(reviewsTable).set({
      aiSummary: parsed.summary ?? null,
      aiPros: parsed.pros ?? [],
      aiCons: parsed.cons ?? [],
      sentimentScore: parsed.sentiment ?? null,
    }).where(eq(reviewsTable.id, reviewId));
  } catch (err) {
    console.error("AI review analysis failed:", err);
  }
}

export async function generateTasteProfile(userId: number) {
  const userReviews = await db
    .select({ rating: reviewsTable.rating, bookId: reviewsTable.bookId })
    .from(reviewsTable)
    .where(eq(reviewsTable.userId, userId))
    .orderBy(desc(reviewsTable.createdAt))
    .limit(20);

  if (userReviews.length === 0) {
    return {
      genres: [
        { genre: "Fiction", percentage: 30 },
        { genre: "Non-Fiction", percentage: 25 },
        { genre: "Mystery", percentage: 20 },
        { genre: "Sci-Fi", percentage: 15 },
        { genre: "Fantasy", percentage: 10 },
      ],
      topAuthors: [],
      readingPace: "moderate",
      favoriteEras: ["contemporary"],
      summary: "Start reviewing books to get your personalized taste profile!",
    };
  }

  const bookIds = userReviews.map(r => r.bookId);
  const books = await db.select({ genres: booksTable.genres, author: booksTable.author })
    .from(booksTable)
    .where(eq(booksTable.id, bookIds[0]));

  const genreCount: Record<string, number> = {};
  const authorCount: Record<string, number> = {};

  for (const book of books) {
    for (const genre of book.genres) {
      genreCount[genre] = (genreCount[genre] ?? 0) + 1;
    }
    authorCount[book.author] = (authorCount[book.author] ?? 0) + 1;
  }

  const total = Object.values(genreCount).reduce((a, b) => a + b, 0) || 1;
  const genres = Object.entries(genreCount)
    .map(([genre, count]) => ({ genre, percentage: Math.round((count / total) * 100) }))
    .sort((a, b) => b.percentage - a.percentage)
    .slice(0, 6);

  const topAuthors = Object.entries(authorCount)
    .sort((a, b) => b[1] - a[1])
    .map(([a]) => a)
    .slice(0, 5);

  return {
    genres,
    topAuthors,
    readingPace: userReviews.length > 10 ? "avid" : "moderate",
    favoriteEras: ["contemporary"],
    summary: `You enjoy ${genres[0]?.genre ?? "diverse"} books most, with ${genres[1]?.genre ?? "varied"} as a close second.`,
  };
}

export async function getRecommendations(userId: number) {
  const [trendingBooks, newestBooks] = await Promise.all([
    db.select().from(booksTable).orderBy(desc(booksTable.trendingScore)).limit(8),
    db.select().from(booksTable).orderBy(desc(booksTable.createdAt)).limit(8),
  ]);

  const userBooks = await db.select({ bookId: reviewsTable.bookId }).from(reviewsTable).where(eq(reviewsTable.userId, userId)).limit(10);

  let forYou = trendingBooks.slice(0, 6);
  let becauseYouLiked: { book: typeof booksTable.$inferSelect; reason: string; basedOn: string }[] = [];

  if (userBooks.length > 0) {
    const baseBookId = userBooks[0].bookId;
    const [baseBook] = await db.select().from(booksTable).where(eq(booksTable.id, baseBookId)).limit(1);
    if (baseBook) {
      const similar = await db.select().from(booksTable).orderBy(desc(booksTable.averageRating)).limit(4);
      becauseYouLiked = similar.map(book => ({
        book,
        reason: `Similar themes to books you've loved`,
        basedOn: baseBook.title,
      }));
    }
  }

  return {
    forYou,
    trending: trendingBooks,
    becauseYouLiked,
    newReleases: newestBooks,
  };
}

export async function semanticSearch(query: string, limit: number = 10) {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-5.2",
      max_completion_tokens: 200,
      messages: [
        {
          role: "system",
          content: "Extract keywords from this book search query for database search. Return just a comma-separated list of key terms.",
        },
        { role: "user", content: query },
      ],
    });
    const keywords = response.choices[0]?.message?.content?.split(",").map(k => k.trim()) ?? [query];

    const allBooks = await db.select().from(booksTable).orderBy(desc(booksTable.trendingScore)).limit(100);
    const lowerQuery = query.toLowerCase();
    const lowerKeywords = keywords.map(k => k.toLowerCase());

    const scored = allBooks.map(book => {
      let score = 0;
      const searchable = `${book.title} ${book.author} ${book.description ?? ""} ${book.genres.join(" ")} ${book.tags.join(" ")}`.toLowerCase();

      if (searchable.includes(lowerQuery)) score += 10;
      for (const kw of lowerKeywords) {
        if (searchable.includes(kw)) score += 2;
      }
      score += book.trendingScore * 0.1;
      return { book, score };
    });

    const results = scored
      .filter(s => s.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map(s => s.book);

    return results.length > 0 ? results : allBooks.slice(0, limit);
  } catch {
    const allBooks = await db.select().from(booksTable).orderBy(desc(booksTable.trendingScore)).limit(limit);
    return allBooks;
  }
}

export async function bookstoreAnalytics(bookstoreId: number) {
  const trendingBooks = await db.select().from(booksTable).orderBy(desc(booksTable.trendingScore)).limit(5);
  const newestBooks = await db.select().from(booksTable).orderBy(desc(booksTable.createdAt)).limit(5);

  const predictedDemand = trendingBooks.slice(0, 3).map((book, i) => ({
    book,
    predictedSales: Math.max(5, Math.round(book.trendingScore * 2) - i * 2),
    confidence: Math.max(0.5, 0.95 - i * 0.1),
    reason: `High trending score and ${book.reviewCount} recent reviews suggest strong demand`,
  }));

  return {
    bookstoreId,
    trendingInRegion: trendingBooks,
    predictedDemand,
    searchedBooks: newestBooks,
    topSellers: [],
    summary: `Based on current trends, focus on ${trendingBooks[0]?.title ?? "top trending titles"} this week.`,
  };
}

export async function chatWithBookGuide(
  message: string,
  history: { role: "user" | "assistant"; content: string }[],
  userId?: number
): Promise<{ message: string; books: typeof booksTable.$inferSelect[] }> {
  const topBooks = await db.select().from(booksTable).orderBy(desc(booksTable.trendingScore)).limit(10);
  const bookContext = topBooks.map(b => `- ${b.title} by ${b.author} (Genres: ${b.genres.join(", ")}, Rating: ${b.averageRating.toFixed(1)})`).join("\n");

  const systemPrompt = `You are BookGuide, an enthusiastic and knowledgeable AI book assistant for the BookDiscovery platform. You help readers find their next great book.

Available books on the platform:
${bookContext}

Your capabilities:
- Recommend books based on preferences
- Suggest similar titles
- Explain why a book fits a reader's taste
- Help explore genres and authors
- Answer questions about books

Be warm, enthusiastic, and conversational. Keep responses concise but helpful.`;

  const messages: OpenAI.ChatCompletionMessageParam[] = [
    { role: "system", content: systemPrompt },
    ...history.map(h => ({ role: h.role, content: h.content }) as OpenAI.ChatCompletionMessageParam),
    { role: "user", content: message },
  ];

  const response = await openai.chat.completions.create({
    model: "gpt-5.2",
    max_completion_tokens: 512,
    messages,
  });

  const reply = response.choices[0]?.message?.content ?? "I'm having trouble right now. Please try again!";

  const mentionedBooks = topBooks.filter(book =>
    reply.toLowerCase().includes(book.title.toLowerCase()) ||
    reply.toLowerCase().includes(book.author.toLowerCase())
  ).slice(0, 3);

  return { message: reply, books: mentionedBooks };
}
