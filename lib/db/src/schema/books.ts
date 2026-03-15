import {
  pgTable,
  serial,
  text,
  varchar,
  integer,
  real,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const booksTable = pgTable(
  "books",
  {
    id: serial("id").primaryKey(),
    title: varchar("title", { length: 500 }).notNull(),
    author: varchar("author", { length: 255 }).notNull(),
    description: text("description"),
    genres: text("genres").array().notNull().default([]),
    tags: text("tags").array().notNull().default([]),
    publicationYear: integer("publication_year"),
    isbn: varchar("isbn", { length: 20 }),
    coverImage: text("cover_image"),
    ebookLink: text("ebook_link"),
    olid: varchar("olid", { length: 50 }),
    averageRating: real("average_rating").notNull().default(0),
    reviewCount: integer("review_count").notNull().default(0),
    trendingScore: real("trending_score").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("books_title_idx").on(table.title),
    index("books_author_idx").on(table.author),
    index("books_trending_idx").on(table.trendingScore),
  ]
);

export const insertBookSchema = createInsertSchema(booksTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  averageRating: true,
  reviewCount: true,
  trendingScore: true,
});

export type InsertBook = z.infer<typeof insertBookSchema>;
export type Book = typeof booksTable.$inferSelect;
