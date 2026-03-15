import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { signToken, requireAuth, AuthRequest } from "../lib/auth.js";
import { RegisterUserBody as RegisterUserBodySchema, LoginUserBody as LoginUserBodySchema, UpdateProfileBody as UpdateProfileBodySchema } from "@workspace/api-zod";

const router = Router();

router.post("/register", async (req, res) => {
  try {
    const body = RegisterUserBodySchema.parse(req.body);
    const existing = await db.select().from(usersTable).where(eq(usersTable.email, body.email)).limit(1);
    if (existing.length > 0) {
      res.status(400).json({ error: "Email already registered" });
      return;
    }
    const passwordHash = await bcrypt.hash(body.password, 12);
    const [user] = await db.insert(usersTable).values({
      name: body.name,
      email: body.email,
      passwordHash,
      role: (body.role as "reader" | "bookstore" | "admin") ?? "reader",
    }).returning();
    const token = signToken({ userId: user.id, role: user.role });
    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        favoriteGenres: user.favoriteGenres,
        isBanned: user.isBanned,
        createdAt: user.createdAt,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Registration failed";
    res.status(400).json({ error: msg });
  }
});

router.post("/login", async (req, res) => {
  try {
    const body = LoginUserBodySchema.parse(req.body);
    const [user] = await db.select().from(usersTable).where(eq(usersTable.email, body.email)).limit(1);
    if (!user) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    if (user.isBanned) {
      res.status(403).json({ error: "Account banned" });
      return;
    }
    const valid = await bcrypt.compare(body.password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid credentials" });
      return;
    }
    const token = signToken({ userId: user.id, role: user.role });
    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        favoriteGenres: user.favoriteGenres,
        isBanned: user.isBanned,
        createdAt: user.createdAt,
      },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Login failed";
    res.status(400).json({ error: msg });
  }
});

router.get("/me", requireAuth, async (req: AuthRequest, res) => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.userId)).limit(1);
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  res.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    favoriteGenres: user.favoriteGenres,
    isBanned: user.isBanned,
    createdAt: user.createdAt,
  });
});

router.put("/profile", requireAuth, async (req: AuthRequest, res) => {
  try {
    const body = UpdateProfileBodySchema.parse(req.body);
    const [user] = await db.update(usersTable).set({
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.bio !== undefined ? { bio: body.bio } : {}),
      ...(body.avatarUrl !== undefined ? { avatarUrl: body.avatarUrl } : {}),
      ...(body.favoriteGenres !== undefined ? { favoriteGenres: body.favoriteGenres } : {}),
      updatedAt: new Date(),
    }).where(eq(usersTable.id, req.user!.userId)).returning();
    res.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      bio: user.bio,
      avatarUrl: user.avatarUrl,
      favoriteGenres: user.favoriteGenres,
      isBanned: user.isBanned,
      createdAt: user.createdAt,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Update failed";
    res.status(400).json({ error: msg });
  }
});

export default router;
