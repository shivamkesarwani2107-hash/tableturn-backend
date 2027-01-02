import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { prisma } from "./db";

export type AuthUser = { userId: string; companyId: string; email: string };
declare global { namespace Express { interface Request { auth?: AuthUser; outletId?: string } } }

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.tableturn_session ?? req.header("authorization")?.replace(/^Bearer\s+/i, "");
    if (!token) return res.status(401).json({ success: false, error: { code: "UNAUTHENTICATED", message: "Sign in required." } });
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) return res.status(503).json({ success: false, error: { code: "AUTH_NOT_CONFIGURED", message: "JWT_SECRET must be configured." } });
    const payload = jwt.verify(token, secret) as AuthUser;
    const user = await prisma.user.findFirst({ where: { id: payload.userId, companyId: payload.companyId, active: true }, select: { id: true, companyId: true, email: true } });
    if (!user) return res.status(401).json({ success: false, error: { code: "UNAUTHENTICATED", message: "Session is no longer valid." } });
    req.auth = { userId: user.id, companyId: user.companyId, email: user.email };
    next();
  } catch {
    res.status(401).json({ success: false, error: { code: "UNAUTHENTICATED", message: "Invalid or expired session." } });
  }
}

export async function requireOutlet(req: Request, res: Response, next: NextFunction) {
  const outletId = req.header("x-outlet-id") ?? String(req.params.outletId ?? req.body?.outletId ?? "");
  if (!req.auth || !outletId) return res.status(400).json({ success: false, error: { code: "OUTLET_REQUIRED", message: "Select an outlet." } });
  const membership = await prisma.membership.findFirst({ where: { outletId, active: true, userId: req.auth.userId, outlet: { companyId: req.auth.companyId } } });
  if (!membership) return res.status(404).json({ success: false, error: { code: "NOT_FOUND", message: "Outlet not found." } });
  req.outletId = outletId;
  next();
}
