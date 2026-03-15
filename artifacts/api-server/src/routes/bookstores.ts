import { Router } from "express";
import { db, bookstoresTable, inventoryTable, booksTable, usersTable } from "@workspace/db";
import { eq, and, desc, sql } from "drizzle-orm";
import { requireAuth, requireRole, AuthRequest } from "../lib/auth.js";
import { CreateBookstoreBody as CreateBookstoreBodySchema, UpdateInventoryBody as UpdateInventoryBodySchema } from "@workspace/api-zod";
import { bookstoreAnalytics } from "../lib/ai.js";

const router = Router();

router.get("/", async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 20);
  const offset = (page - 1) * limit;

  const [stores, [{ count }]] = await Promise.all([
    db.select().from(bookstoresTable).orderBy(desc(bookstoresTable.createdAt)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(bookstoresTable),
  ]);

  res.json({ bookstores: stores, total: Number(count), page, totalPages: Math.ceil(Number(count) / limit) });
});

router.post("/", requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = CreateBookstoreBodySchema.parse(req.body);
    const [store] = await db.insert(bookstoresTable).values({
      ownerId: req.user!.userId,
      ...body,
    }).returning();
    res.status(201).json(store);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to create bookstore";
    res.status(400).json({ error: msg });
  }
});

router.get("/:id", async (req, res) => {
  const id = Number(req.params.id);
  const [store] = await db.select().from(bookstoresTable).where(eq(bookstoresTable.id, id)).limit(1);
  if (!store) { res.status(404).json({ error: "Bookstore not found" }); return; }

  const [inventoryCount] = await db.select({ count: sql<number>`count(*)` }).from(inventoryTable).where(eq(inventoryTable.bookstoreId, id));
  const topInventory = await db.select({ book: booksTable }).from(inventoryTable).innerJoin(booksTable, eq(inventoryTable.bookId, booksTable.id)).where(and(eq(inventoryTable.bookstoreId, id), eq(inventoryTable.available, true))).orderBy(desc(booksTable.trendingScore)).limit(6);

  res.json({
    ...store,
    inventoryCount: Number(inventoryCount?.count ?? 0),
    topBooks: topInventory.map(i => i.book),
  });
});

router.put("/:id", requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const [existing] = await db.select().from(bookstoresTable).where(eq(bookstoresTable.id, id)).limit(1);
    if (!existing) { res.status(404).json({ error: "Bookstore not found" }); return; }
    if (existing.ownerId !== req.user!.userId && req.user!.role !== "admin") {
      res.status(403).json({ error: "Forbidden" }); return;
    }
    const body = CreateBookstoreBodySchema.parse(req.body);
    const [store] = await db.update(bookstoresTable).set({ ...body, updatedAt: new Date() }).where(eq(bookstoresTable.id, id)).returning();
    res.json(store);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update bookstore";
    res.status(400).json({ error: msg });
  }
});

router.get("/:id/inventory", async (req, res) => {
  const id = Number(req.params.id);
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Number(req.query.limit) || 20);
  const offset = (page - 1) * limit;

  const [items, [{ count }]] = await Promise.all([
    db.select({
      id: inventoryTable.id,
      bookstoreId: inventoryTable.bookstoreId,
      bookId: inventoryTable.bookId,
      quantity: inventoryTable.quantity,
      price: inventoryTable.price,
      available: inventoryTable.available,
      updatedAt: inventoryTable.updatedAt,
      book: booksTable,
    }).from(inventoryTable)
      .innerJoin(booksTable, eq(inventoryTable.bookId, booksTable.id))
      .where(eq(inventoryTable.bookstoreId, id))
      .limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)` }).from(inventoryTable).where(eq(inventoryTable.bookstoreId, id)),
  ]);

  res.json({ inventory: items, total: Number(count), page, totalPages: Math.ceil(Number(count) / limit) });
});

router.post("/:id/inventory", requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const body = UpdateInventoryBodySchema.parse(req.body);
    const [existing] = await db.select().from(bookstoresTable).where(eq(bookstoresTable.id, id)).limit(1);
    if (!existing) { res.status(404).json({ error: "Bookstore not found" }); return; }
    if (existing.ownerId !== req.user!.userId && req.user!.role !== "admin") {
      res.status(403).json({ error: "Forbidden" }); return;
    }

    const existingItem = await db.select().from(inventoryTable).where(and(eq(inventoryTable.bookstoreId, id), eq(inventoryTable.bookId, body.bookId))).limit(1);

    let item;
    if (existingItem.length > 0) {
      [item] = await db.update(inventoryTable).set({
        quantity: body.quantity,
        ...(body.price !== undefined ? { price: body.price } : {}),
        ...(body.available !== undefined ? { available: body.available } : {}),
        updatedAt: new Date(),
      }).where(eq(inventoryTable.id, existingItem[0].id)).returning();
    } else {
      [item] = await db.insert(inventoryTable).values({
        bookstoreId: id,
        bookId: body.bookId,
        quantity: body.quantity,
        price: body.price,
        available: body.available ?? body.quantity > 0,
      }).returning();
    }

    const [book] = await db.select().from(booksTable).where(eq(booksTable.id, body.bookId)).limit(1);
    res.json({ ...item, book });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to update inventory";
    res.status(400).json({ error: msg });
  }
});

router.get("/:id/analytics", requireAuth, async (req: AuthRequest, res) => {
  try {
    const id = Number(req.params.id);
    const [existing] = await db.select().from(bookstoresTable).where(eq(bookstoresTable.id, id)).limit(1);
    if (!existing) { res.status(404).json({ error: "Bookstore not found" }); return; }
    if (existing.ownerId !== req.user!.userId && req.user!.role !== "admin") {
      res.status(403).json({ error: "Forbidden" }); return;
    }
    const analytics = await bookstoreAnalytics(id);
    res.json(analytics);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Failed to get analytics";
    res.status(500).json({ error: msg });
  }
});

router.get("/:bookstoreId/books/:bookId/availability", async (req, res) => {
  const { bookstoreId, bookId } = req.params;
  const [item] = await db.select().from(inventoryTable).where(and(eq(inventoryTable.bookstoreId, Number(bookstoreId)), eq(inventoryTable.bookId, Number(bookId)))).limit(1);
  if (!item) {
    res.json({ available: false, quantity: 0 });
    return;
  }
  res.json({ available: item.available, quantity: item.quantity, price: item.price });
});

export default router;
