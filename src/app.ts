import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import { env } from "./config/env.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { outletsRouter } from "./modules/outlets/outlets.routes.js";
import { menuRouter } from "./modules/menu/menu.routes.js";
import { ordersRouter } from "./modules/orders/orders.routes.js";
import { kitchenRouter } from "./modules/kitchen/kitchen.routes.js";
import { importsRouter } from "./modules/imports/imports.routes.js";
import { reportsRouter } from "./modules/reports/reports.routes.js";
import { healthRouter } from "./modules/health/health.routes.js";
import { notFoundHandler } from "./middleware/not-found.middleware.js";
import { errorHandler } from "./middleware/error.middleware.js";

export const app = express();

app.use(helmet());
app.use(cors({ origin: env.FRONTEND_ORIGIN, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(morgan("dev"));

app.get("/", (_req, res) => {
  res.json({ success: true, message: "TableTurn API is running." });
});

app.use("/api/v1/health", healthRouter);
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/outlets", outletsRouter);
app.use("/api/v1/menu", menuRouter);
app.use("/api/v1/orders", ordersRouter);
app.use("/api/v1/kitchen", kitchenRouter);
app.use("/api/v1/imports", importsRouter);
app.use("/api/v1/reports", reportsRouter);

app.use(notFoundHandler);
app.use(errorHandler);