import {
  pgTable,
  serial,
  integer,
  varchar,
  text,
  boolean,
  timestamp,
  unique,
  index,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";
import { booksTable } from "./books";

export const readingListsTable = pgTable(
  "reading_lists",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    isPublic: boolean("is_public").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [index("reading_lists_user_idx").on(table.userId)]
);

export const readingListBooksTable = pgTable(
  "reading_list_books",
  {
    id: serial("id").primaryKey(),
    listId: integer("list_id")
      .notNull()
      .references(() => readingListsTable.id, { onDelete: "cascade" }),
    bookId: integer("book_id")
      .notNull()
      .references(() => booksTable.id, { onDelete: "cascade" }),
    addedAt: timestamp("added_at").notNull().defaultNow(),
  },
  (table) => [
    unique("reading_list_books_unique").on(table.listId, table.bookId),
    index("reading_list_books_list_idx").on(table.listId),
  ]
);

export const insertReadingListSchema = createInsertSchema(
  readingListsTable
).omit({ id: true, createdAt: true, updatedAt: true });

export type InsertReadingList = z.infer<typeof insertReadingListSchema>;
export type ReadingList = typeof readingListsTable.$inferSelect;
