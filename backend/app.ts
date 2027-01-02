import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "./db";
import { requireAuth, requireOutlet } from "./auth";

const app = express();
const allowedOrigins = (process.env.CORS_ORIGIN ?? "http://localhost:5173").split(",").map(v => v.trim()).filter(Boolean);
app.disable("x-powered-by");
app.use(helmet());
app.use(cors({ origin(origin, callback) { if (!origin || allowedOrigins.includes(origin)) return callback(null, true); callback(new Error("Origin is not allowed by CORS")); }, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

app.get("/", (_req, res) => res.json({ success: true, message: "TableTurn API", apiVersion: "1.0.0" }));
app.get("/api/v1/health", async (_req, res) => {
  try { await prisma.$queryRaw`SELECT 1`; res.json({ success: true, data: { status: "ok", database: "connected", apiVersion: "1.0.0" } }); }
  catch { res.status(503).json({ success: false, error: { code: "NOT_READY", message: "Database is not reachable." } }); }
});

app.post("/api/v1/auth/login", async (req, res) => {
  const parsed = z.object({ email: z.string().email(), password: z.string().min(1), companySlug: z.string().default(process.env.COMPANY_SLUG ?? "sunset-shacks") }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Valid email and password are required." } });
  const company = await prisma.company.findUnique({ where: { slug: parsed.data.companySlug } });
  const user = company ? await prisma.user.findFirst({ where: { companyId: company.id, email: parsed.data.email.toLowerCase(), active: true } }) : null;
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) return res.status(401).json({ success: false, error: { code: "INVALID_CREDENTIALS", message: "Email or password is incorrect." } });
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) return res.status(503).json({ success: false, error: { code: "AUTH_NOT_CONFIGURED", message: "JWT_SECRET must be configured." } });
  const token = jwt.sign({ userId: user.id, companyId: user.companyId, email: user.email }, secret, { expiresIn: "12h" });
  res.cookie("tableturn_session", token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 12 * 60 * 60 * 1000 });
  res.json({ success: true, data: { id: user.id, name: user.name, email: user.email } });
});
app.post("/api/v1/auth/logout", (_req, res) => { res.clearCookie("tableturn_session"); res.json({ success: true }); });

app.get("/api/v1/outlets", requireAuth, async (req, res) => {
  const memberships = await prisma.membership.findMany({ where: { userId: req.auth!.userId, active: true, outlet: { companyId: req.auth!.companyId } }, include: { outlet: true } });
  res.json({ success: true, data: memberships.map(m => ({ ...m.outlet, role: m.role, station: m.station })) });
});
app.get("/api/v1/outlets/:outletId/menu", requireAuth, requireOutlet, async (req, res) => {
  const local = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
  const [hour] = local.split(":").map(Number); const happy = hour >= 16 && hour < 19;
  const rows = await prisma.outletMenuItem.findMany({ where: { outletId: req.outletId, available: true, menuItem: { active: true, companyId: req.auth!.companyId } }, include: { menuItem: true }, orderBy: { menuItem: { name: "asc" } } });
  res.json({ success: true, data: rows.map(row => ({ id: row.menuItem.id, code: row.menuItem.code, name: row.menuItem.name, section: row.menuItem.section, station: row.menuItem.station, pricePaise: happy && row.menuItem.station === "BAR" && row.happyHourPaise !== null ? row.happyHourPaise : row.pricePaise, happyHourApplied: Boolean(happy && row.menuItem.station === "BAR" && row.happyHourPaise !== null), gstRateBps: row.gstRateBps })) });
});

const openTabInput = z.object({ outletId: z.string().uuid(), placeId: z.string().uuid() });
app.post("/api/v1/tabs/open-or-resume", requireAuth, requireOutlet, async (req, res) => {
  const input = openTabInput.safeParse({ ...req.body, outletId: req.outletId });
  if (!input.success) return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Valid outletId and placeId are required." } });
  const place = await prisma.servicePlace.findFirst({ where: { id: input.data.placeId, outletId: req.outletId, active: true, outlet: { companyId: req.auth!.companyId } } });
  if (!place) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Place not found." } });
  const existing = await prisma.tab.findFirst({ where: { companyId: req.auth!.companyId, outletId: req.outletId, placeId: place.id, status: { in: ["OPEN", "PARTIALLY_PAID"] } }, include: { place: true } });
  if (existing) return res.json({ success: true, data: existing });
  try {
    const tab = await prisma.tab.create({ data: { companyId: req.auth!.companyId, outletId: req.outletId!, placeId: place.id, openedById: req.auth!.userId }, include: { place: true } });
    return res.status(201).json({ success: true, data: tab });
  } catch (error) {
    // The partial unique index in seed.ts arbitrates simultaneous opens.
    const raced = await prisma.tab.findFirst({ where: { companyId: req.auth!.companyId, outletId: req.outletId, placeId: place.id, status: { in: ["OPEN", "PARTIALLY_PAID"] } }, include: { place: true } });
    if (raced) return res.json({ success: true, data: raced });
    throw error;
  }
});
app.get("/api/v1/tabs/:id", requireAuth, async (req, res) => {
  const tab = await prisma.tab.findFirst({ where: { id: req.params.id, companyId: req.auth!.companyId }, include: { place: true, orders: { include: { lines: { include: { menuItem: true } }, tickets: true } }, payments: true } });
  if (!tab) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Tab not found." } });
  res.json({ success: true, data: tab });
});

const orderInput = z.object({ outletId: z.string().uuid(), tabId: z.string().uuid().optional(), source: z.enum(["COUNTER","CAPTAIN","TABLE_QR","ORDER_DESK"]).default("CAPTAIN"), idempotencyKey: z.string().min(8), items: z.array(z.object({ menuItemId: z.string().uuid(), quantity: z.number().int().min(1).max(99) })).min(1) });
app.post("/api/v1/orders", requireAuth, requireOutlet, async (req, res) => {
  const input = orderInput.safeParse({ ...req.body, outletId: req.outletId });
  if (!input.success) return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid order payload." } });
  const existing = await prisma.order.findFirst({ where: { companyId: req.auth!.companyId, idempotencyKey: input.data.idempotencyKey }, include: { lines: true, tickets: true } });
  if (existing) return res.status(200).json({ success: true, data: existing });
  try {
    const order = await prisma.$transaction(async tx => {
      if (input.data.tabId) {
        const tab = await tx.tab.findFirst({ where: { id: input.data.tabId, companyId: req.auth!.companyId, outletId: req.outletId, status: { in: ["OPEN","PARTIALLY_PAID"] } } });
        if (!tab) throw new Error("TAB_NOT_FOUND");
      }
      const menu = await tx.outletMenuItem.findMany({ where: { outletId: req.outletId, available: true, menuItemId: { in: input.data.items.map(i => i.menuItemId) }, menuItem: { companyId: req.auth!.companyId, active: true } }, include: { menuItem: true } });
      if (menu.length !== new Set(input.data.items.map(i => i.menuItemId)).size) throw new Error("ITEM_UNAVAILABLE");
      if (menu.some(row => row.gstRateBps === null)) throw new Error("GST_NOT_CONFIGURED");
      const local = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
      const [hour] = local.split(":").map(Number); const happy = hour >= 16 && hour < 19;
      let subtotal = 0, tax = 0;
      const lines = input.data.items.map(item => {
        const row = menu.find(m => m.menuItemId === item.menuItemId)!;
        const hhApplied = happy && row.menuItem.station === "BAR" && row.happyHourPaise !== null;
        const unit = hhApplied ? row.happyHourPaise! : row.pricePaise;
        const base = unit * item.quantity;
        const lineTax = Math.round(base * (row.gstRateBps ?? 0) / 10000);
        subtotal += base; tax += lineTax;
        return { menuItemId: item.menuItemId, quantity: item.quantity, unitPricePaise: unit, hhApplied, gstRateBps: row.gstRateBps ?? 0, gstPaise: lineTax, lineTotalPaise: base + lineTax };
      });
      const created = await tx.order.create({ data: { companyId: req.auth!.companyId, outletId: req.outletId!, tabId: input.data.tabId, placedById: req.auth!.userId, source: input.data.source, subtotalPaise: subtotal, gstPaise: tax, totalPaise: subtotal + tax, idempotencyKey: input.data.idempotencyKey, lines: { create: lines } }, include: { lines: true } });
      for (const station of [...new Set(menu.map(m => m.menuItem.station))]) {
        const stationLines = created.lines.filter(line => menu.find(row => row.menuItemId === line.menuItemId)?.menuItem.station === station);
        await tx.kitchenTicket.create({
          data: {
            companyId: req.auth!.companyId,
            outletId: req.outletId!,
            orderId: created.id,
            station,
            lines: { create: stationLines.map(line => ({ orderLineId: line.id })) },
          },
        });
      }
      return created;
    });
    res.status(201).json({ success: true, data: order });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    res.status(message === "TAB_NOT_FOUND" || message === "ITEM_UNAVAILABLE" || message === "GST_NOT_CONFIGURED" ? 409 : 500).json({ success: false, error: { code: message || "ORDER_FAILED", message: message === "ITEM_UNAVAILABLE" ? "One or more items are unavailable at this outlet." : message === "TAB_NOT_FOUND" ? "Open tab not found." : message === "GST_NOT_CONFIGURED" ? "GST rate for one or more menu items is awaiting client confirmation; order blocked." : "Order could not be saved." } });
  }
});
app.post("/api/v1/orders/:id/status", requireAuth, async (req, res) => {
  const parsed = z.object({ status: z.enum(["ACCEPTED","PREPARING","READY","SERVED","CANCELLED"]) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "A valid next status is required." } });
  const current = await prisma.order.findFirst({ where: { id: req.params.id, companyId: req.auth!.companyId } });
  if (!current) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Order not found." } });
  const allowed: Record<string, string[]> = { NEW: ["ACCEPTED","CANCELLED"], ACCEPTED: ["PREPARING","CANCELLED"], PREPARING: ["READY"], READY: ["SERVED"], SERVED: [], CANCELLED: [] };
  if (!allowed[current.status].includes(parsed.data.status)) return res.status(409).json({ success: false, error: { code: "ILLEGAL_TRANSITION", message: `Cannot move order from ${current.status} to ${parsed.data.status}.` } });
  const changed = await prisma.order.updateMany({ where: { id: current.id, companyId: req.auth!.companyId, status: current.status }, data: { status: parsed.data.status } });
  if (!changed.count) return res.status(409).json({ success: false, error: { code: "STALE_STATUS", message: "Order changed concurrently. Refresh and retry." } });
  const updated = await prisma.order.findUnique({ where: { id: current.id }, include: { lines: true, tickets: true } });
  res.json({ success: true, data: updated });
});

const paymentInput = z.object({ amountPaise: z.number().int().positive(), method: z.enum(["CASH","CARD","UPI"]), idempotencyKey: z.string().min(8) });
app.post("/api/v1/tabs/:id/payments", requireAuth, async (req, res) => {
  const parsed = paymentInput.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, error: { code: "VALIDATION_ERROR", message: "A positive amount, tender method and idempotency key are required." } });
  const tab = await prisma.tab.findFirst({ where: { id: req.params.id, companyId: req.auth!.companyId, status: { in: ["OPEN","PARTIALLY_PAID"] } } });
  if (!tab) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Open tab not found." } });
  try {
    const result = await prisma.$transaction(async tx => {
      const existing = await tx.payment.findFirst({ where: { companyId: req.auth!.companyId, idempotencyKey: parsed.data.idempotencyKey } });
      if (existing) return { payment: existing, replay: true };
      const orders = await tx.order.aggregate({ where: { tabId: tab.id, companyId: req.auth!.companyId }, _sum: { totalPaise: true } });
      const payments = await tx.payment.aggregate({ where: { tabId: tab.id, companyId: req.auth!.companyId }, _sum: { amountPaise: true } });
      const due = (orders._sum.totalPaise ?? 0) - (payments._sum.amountPaise ?? 0);
      if (parsed.data.amountPaise > due) throw new Error("PAYMENT_EXCEEDS_BALANCE");
      const payment = await tx.payment.create({ data: { companyId: req.auth!.companyId, outletId: tab.outletId, tabId: tab.id, amountPaise: parsed.data.amountPaise, method: parsed.data.method, receivedById: req.auth!.userId, idempotencyKey: parsed.data.idempotencyKey } });
      const paid = (payments._sum.amountPaise ?? 0) + parsed.data.amountPaise;
      if (paid === (orders._sum.totalPaise ?? 0)) await tx.tab.update({ where: { id: tab.id }, data: { status: "SETTLED", closedAt: new Date() } });
      else await tx.tab.update({ where: { id: tab.id }, data: { status: "PARTIALLY_PAID" } });
      return { payment, replay: false };
    }, { isolationLevel: "Serializable" });
    res.status(result.replay ? 200 : 201).json({ success: true, data: result.payment });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    res.status(message === "PAYMENT_EXCEEDS_BALANCE" ? 409 : 500).json({ success: false, error: { code: message || "PAYMENT_FAILED", message: message === "PAYMENT_EXCEEDS_BALANCE" ? "Payment cannot exceed the outstanding tab balance." : "Payment could not be recorded." } });
  }
});

app.get("/api/v1/orders/:id", requireAuth, async (req, res) => {
  const order = await prisma.order.findFirst({ where: { id: req.params.id, companyId: req.auth!.companyId }, include: { lines: true, tickets: true } });
  if (!order) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Order not found." } });
  res.json({ success: true, data: order });
});
app.get("/api/v1/kitchen/tickets", requireAuth, requireOutlet, async (req, res) => {
  const station = z.enum(["BAR","KITCHEN","TANDOOR","PIZZA","BEACH"]).safeParse(req.query.station);
  if (!station.success) return res.status(400).json({ success: false, error: { code: "INVALID_STATION", message: "Valid station is required." } });
  const tickets = await prisma.kitchenTicket.findMany({ where: { companyId: req.auth!.companyId, outletId: req.outletId, station: station.data, status: { in: ["NEW","PREPARING"] } }, include: { lines: { include: { orderLine: { include: { menuItem: true } } } }, order: { include: { tab: { include: { place: true } } } } }, orderBy: { sequence: "asc" } });
  res.json({ success: true, data: tickets });
});
app.post("/api/v1/kitchen/tickets/:id/ready", requireAuth, async (req, res) => {
  const ticket = await prisma.kitchenTicket.findFirst({ where: { id: req.params.id, companyId: req.auth!.companyId } });
  if (!ticket) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Ticket not found." } });
  if (ticket.status !== "NEW" && ticket.status !== "PREPARING") return res.status(409).json({ success: false, error: { code: "ILLEGAL_TRANSITION", message: "Ticket cannot be marked ready from its current state." } });
  const updated = await prisma.kitchenTicket.update({ where: { id: ticket.id }, data: { status: "READY" } });
  res.json({ success: true, data: updated });
});

app.use((_req, res) => res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "The requested API route does not exist." } }));
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => { res.status(500).json({ success: false, error: { code: "INTERNAL_SERVER_ERROR", message: process.env.NODE_ENV === "production" ? "Unexpected server error." : error instanceof Error ? error.message : "Unexpected server error." } }); });
export default app;
