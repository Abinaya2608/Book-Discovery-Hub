import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import booksRouter from "./books.js";
import reviewsRouter from "./reviews.js";
import bookstoresRouter from "./bookstores.js";
import usersRouter from "./users.js";
import readingListsRouter from "./readingLists.js";
import notificationsRouter from "./notifications.js";
import aiRouter from "./ai.js";
import adminRouter from "./admin.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/books", booksRouter);
router.use("/reviews", reviewsRouter);
router.use("/bookstores", bookstoresRouter);
router.use("/users", usersRouter);
router.use("/reading-lists", readingListsRouter);
router.use("/notifications", notificationsRouter);
router.use("/ai", aiRouter);
router.use("/admin", adminRouter);

export default router;
