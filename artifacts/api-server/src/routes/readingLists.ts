import { Router } from "express";
import { db, readingListsTable, readingListBooksTable, booksTable } from "@workspace/db";
import { eq, and, sql } from "drizzle-orm";
import { requireAuth, AuthRequest } from "../lib/auth.js";
import { CreateReadingListBody as CreateReadingListBodySchema, AddBookToReadingListBody as AddBookToListBodySchema } from "@workspace/api-zod";

const router = Router();

async function getListWithBooks(listId: number) {
  const [list] = await db.select().from(readingListsTable).where(eq(readingListsTable.id, listId)).limit(1);
  if (!list) return null;

  const books = await db
    .select({ book: booksTable })
    .from(readingListBooksTable)
    .innerJoin(booksTable, eq(readingListBooksTable.bookId, booksTable.id))
    .where(eq(readingListBooksTable.listId, listId));

  return { ...list, bookCount: books.length, books: books.map(b => b.book) };
}

router.get("/", requireAuth, async (req: AuthRequest, res) => {
  const lists = await db.select().from(readingListsTable).where(eq(readingListsTable.userId, req.user!.userId));
  const withBooks = await Promise.all(lists.map(l => getListWithBooks(l.id)));
  res.json({ readingLists: withBooks.filter(Boolean) });
});

router.post("/", requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = CreateReadingListBodySchema.parse(req.body);
    const [list] = await db.insert(readingListsTable).values({
      userId: req.user!.userId,
      name: body.name,
      description: body.description,
      isPublic: body.isPublic ?? false,
    }).returning();
    const withBooks = await getListWithBooks(list.id);
    res.status(201).json(withBooks);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to create reading list";
    res.status(400).json({ error: msg });
  }
});

router.post("/:id/books", requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const body = AddBookToListBodySchema.parse(req.body);
    const [list] = await db.select().from(readingListsTable).where(eq(readingListsTable.id, id)).limit(1);
    if (!list) { res.status(404).json({ error: "Reading list not found" }); return; }
    if (list.userId !== req.user!.userId) { res.status(403).json({ error: "Forbidden" }); return; }

    const existing = await db.select().from(readingListBooksTable).where(and(eq(readingListBooksTable.listId, id), eq(readingListBooksTable.bookId, body.bookId))).limit(1);
    if (existing.length === 0) {
      await db.insert(readingListBooksTable).values({ listId: id, bookId: body.bookId });
    }
    res.json({ success: true, message: "Book added to reading list" });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to add book";
    res.status(400).json({ error: msg });
  }
});

router.delete("/:id/books", requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const body = AddBookToListBodySchema.parse(req.body);
    const [list] = await db.select().from(readingListsTable).where(eq(readingListsTable.id, id)).limit(1);
    if (!list) { res.status(404).json({ error: "Reading list not found" }); return; }
    if (list.userId !== req.user!.userId) { res.status(403).json({ error: "Forbidden" }); return; }

    await db.delete(readingListBooksTable).where(and(eq(readingListBooksTable.listId, id), eq(readingListBooksTable.bookId, body.bookId)));
    res.json({ success: true, message: "Book removed from reading list" });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to remove book";
    res.status(400).json({ error: msg });
  }
});

export default router;
