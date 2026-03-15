import {
  pgTable,
  serial,
  integer,
  varchar,
  text,
  boolean,
  real,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const bookstoresTable = pgTable(
  "bookstores",
  {
    id: serial("id").primaryKey(),
    ownerId: integer("owner_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    address: varchar("address", { length: 500 }).notNull(),
    city: varchar("city", { length: 100 }).notNull(),
    state: varchar("state", { length: 100 }),
    country: varchar("country", { length: 100 }).notNull(),
    phone: varchar("phone", { length: 30 }),
    website: text("website"),
    logoUrl: text("logo_url"),
    lat: real("lat"),
    lng: real("lng"),
    isVerified: boolean("is_verified").notNull().default(false),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (table) => [
    index("bookstores_city_idx").on(table.city),
    index("bookstores_owner_idx").on(table.ownerId),
  ]
);

export const insertBookstoreSchema = createInsertSchema(bookstoresTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  isVerified: true,
});

export type InsertBookstore = z.infer<typeof insertBookstoreSchema>;
export type Bookstore = typeof bookstoresTable.$inferSelect;
