import {
  pgTable,
  serial,
  integer,
  real,
  boolean,
  timestamp,
  unique,
  index,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { bookstoresTable } from "./bookstores";
import { booksTable } from "./books";

export const inventoryTable = pgTable(
  "inventory",
  {
    id: serial("id").primaryKey(),
    bookstoreId: integer("bookstore_id")
      .notNull()
      .references(() => bookstoresTable.id, { onDelete: "cascade" }),
    bookId: integer("book_id")
      .notNull()
      .references(() => booksTable.id, { onDelete: "cascade" }),
    quantity: integer("quantity").notNull().default(0),
    price: real("price"),
    available: boolean("available").notNull().default(true),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    unique("inventory_bookstore_book_unique").on(
      table.bookstoreId,
      table.bookId
    ),
    index("inventory_bookstore_idx").on(table.bookstoreId),
    index("inventory_book_idx").on(table.bookId),
  ]
);

export const insertInventorySchema = createInsertSchema(inventoryTable).omit({
  id: true,
  updatedAt: true,
});

export type InsertInventory = z.infer<typeof insertInventorySchema>;
export type Inventory = typeof inventoryTable.$inferSelect;
