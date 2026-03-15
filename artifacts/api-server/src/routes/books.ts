import { Router } from "express";
import { db, booksTable, reviewsTable, usersTable, inventoryTable, bookstoresTable } from "@workspace/db";
import { eq, ilike, or, desc, sql, and } from "drizzle-orm";
import { requireAuth, requireRole, optionalAuth, AuthRequest } from "../lib/auth.js";
import { CreateBookBody as CreateBookBodySchema } from "@workspace/api-zod";
import { searchOpenLibrary, fetchOLWorkDetail, type OLBook } from "../lib/open-library.js";

const router = Router();

router.get("/trending", async (req, res) => {
  const limit = Number(req.query.limit) || 10;
  const books = await db
    .select()
    .from(booksTable)
    .orderBy(desc(booksTable.trendingScore))
    .limit(limit);
  res.json({ books, total: books.length, page: 1, totalPages: 1 });
});

router.get("/", async (req, res) => {
  const search = req.query.search as string | undefined;
  const genre = req.query.genre as string | undefined;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 20);
  const sortBy = (req.query.sortBy as string) || "trending";
  const offset = (page - 1) * limit;

  const conditions: ReturnType<typeof ilike>[] = [];
  if (search) {
    conditions.push(
      or(
        ilike(booksTable.title, `%${search}%`),
        ilike(booksTable.author, `%${search}%`)
      )!
    );
  }
  if (genre) {
    conditions.push(sql`${genre} = ANY(${booksTable.genres})` as any);
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const orderCol =
    sortBy === "newest" ? desc(booksTable.createdAt)
    : sortBy === "rating" ? desc(booksTable.averageRating)
    : sortBy === "title" ? booksTable.title
    : desc(booksTable.trendingScore);

  const [books, [{ count }]] = await Promise.all([
    db.select().from(booksTable).where(where).orderBy(orderCol).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(booksTable).where(where),
  ]);

  res.json({
    books,
    total: Number(count),
    page,
    totalPages: Math.ceil(Number(count) / limit),
  });
});

router.get("/search-worldwide", async (req, res) => {
  const query = (req.query.q as string || "").trim();
  if (!query) {
    res.json({ localBooks: [], externalBooks: [], total: 0 });
    return;
  }
  const limit = Math.min(40, Number(req.query.limit) || 20);

  const [localBooks, olBooks] = await Promise.all([
    db.select().from(booksTable).where(
      or(
        ilike(booksTable.title, `%${query}%`),
        ilike(booksTable.author, `%${query}%`)
      )!
    ).orderBy(desc(booksTable.trendingScore)).limit(20),
    searchOpenLibrary(query, limit).catch(() => [] as OLBook[]),
  ]);

  const localIsbns   = new Set(localBooks.map(b => b.isbn).filter(Boolean));
  const localOlids   = new Set(localBooks.map(b => (b as any).olid).filter(Boolean));
  const localTitles  = new Set(localBooks.map(b => b.title.toLowerCase()));

  const externalBooks = olBooks.filter(b => {
    if (b.isbn && localIsbns.has(b.isbn)) return false;
    if (localOlids.has(b.olid)) return false;
    if (localTitles.has(b.title.toLowerCase())) return false;
    return true;
  });

  res.json({
    localBooks,
    externalBooks,
    total: localBooks.length + externalBooks.length,
  });
});

router.post("/import", async (req, res) => {
  const { olid, title, author, coverImage, publicationYear, genres, tags, isbn, description, averageRating, reviewCount } = req.body as OLBook & { olid: string };
  if (!olid || !title || !author) {
    res.status(400).json({ error: "olid, title, and author are required" });
    return;
  }

  const existing = await db.select().from(booksTable).where(
    or(
      sql`${booksTable}.olid = ${olid}`,
      isbn ? and(eq(booksTable.isbn, isbn)) : undefined,
      and(ilike(booksTable.title, title), ilike(booksTable.author, author)),
    )!
  ).limit(1);

  if (existing.length > 0) {
    res.json({ book: existing[0], imported: false });
    return;
  }

  let finalDescription = description;
  if (!finalDescription) {
    try {
      const detail = await fetchOLWorkDetail(olid);
      finalDescription = detail.description ?? null;
    } catch {
      finalDescription = null;
    }
  }

  const [book] = await db.insert(booksTable).values({
    title,
    author,
    description: finalDescription ?? undefined,
    genres: genres ?? [],
    tags: tags ?? [],
    publicationYear: publicationYear ?? undefined,
    isbn: isbn ?? undefined,
    coverImage: coverImage ?? undefined,
    averageRating: averageRating ?? 0,
    reviewCount: reviewCount ?? 0,
    trendingScore: 0,
    olid,
  } as any).returning();

  res.status(201).json({ book, imported: true });
});

router.post("/", requireAuth, requireRole("admin"), async (req: AuthRequest, res) => {
  try {
    const body = CreateBookBodySchema.parse(req.body);
    const [book] = await db.insert(booksTable).values({
      title: body.title,
      author: body.author,
      description: body.description,
      genres: body.genres ?? [],
      tags: body.tags ?? [],
      publicationYear: body.publicationYear,
      isbn: body.isbn,
      coverImage: body.coverImage,
      ebookLink: body.ebookLink,
    }).returning();
    res.status(201).json(book);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to create book";
    res.status(400).json({ error: msg });
  }
});

router.get("/:id", optionalAuth, async (req: AuthRequest, res) => {
  const id = Number(req.params.id);
  const [book] = await db.select().from(booksTable).where(eq(booksTable.id, id)).limit(1);
  if (!book) { res.status(404).json({ error: "Book not found" }); return; }

  const nearbyInventory = await db
    .select({
      bookstoreId: bookstoresTable.id,
      bookstoreName: bookstoresTable.name,
      lat: bookstoresTable.lat,
      lng: bookstoresTable.lng,
      available: inventoryTable.available,
      quantity: inventoryTable.quantity,
      price: inventoryTable.price,
    })
    .from(inventoryTable)
    .innerJoin(bookstoresTable, eq(inventoryTable.bookstoreId, bookstoresTable.id))
    .where(and(eq(inventoryTable.bookId, id), eq(inventoryTable.available, true)))
    .limit(10);

  const nearbyBookstores = nearbyInventory.map((inv) => ({
    bookstoreId: inv.bookstoreId,
    bookstoreName: inv.bookstoreName,
    distance: null,
    available: inv.available,
    quantity: inv.quantity,
    price: inv.price,
  }));

  let userReview = null;
  if (req.user) {
    const [rev] = await db
      .select()
      .from(reviewsTable)
      .where(and(eq(reviewsTable.bookId, id), eq(reviewsTable.userId, req.user.userId)))
      .limit(1);
    if (rev) {
      const [reviewer] = await db.select({ name: usersTable.name, avatarUrl: usersTable.avatarUrl }).from(usersTable).where(eq(usersTable.id, rev.userId)).limit(1);
      userReview = { ...rev, userName: reviewer?.name ?? "", userAvatarUrl: reviewer?.avatarUrl ?? null, isLikedByUser: false, commentCount: rev.commentCount };
    }
  }

  res.json({ ...book, nearbyBookstores, userReview, inReadingList: false });
});

router.put("/:id", requireAuth, requireRole("admin"), async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const body = CreateBookBodySchema.parse(req.body);
    const [book] = await db.update(booksTable).set({
      ...body,
      genres: body.genres ?? [],
      tags: body.tags ?? [],
      updatedAt: new Date(),
    }).where(eq(booksTable.id, id)).returning();
    res.json(book);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update book";
    res.status(400).json({ error: msg });
  }
});

router.get("/:id/trending", async (req, res) => {
  const id = Number(req.params.id);
  const [book] = await db.select().from(booksTable).where(eq(booksTable.id, id)).limit(1);
  if (!book) { res.status(404).json({ error: "Book not found" }); return; }

  const [likeCount] = await db.select({ count: sql<number>`count(*)` }).from(reviewsTable).where(eq(reviewsTable.bookId, id));

  res.json({
    bookId: id,
    score: book.trendingScore,
    reviewVolume: book.reviewCount,
    sentiment: 0.7,
    likeCount: Number(likeCount?.count ?? 0),
    listAdditions: 0,
  });
});

export default router;
