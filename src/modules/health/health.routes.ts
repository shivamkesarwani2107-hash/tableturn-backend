import { Router } from "express";

export const healthRouter = Router();

// Liveness check only: this confirms the API process is responding.
// Database and Redis readiness will be reported separately once those clients
// are initialized and connection checks are implemented.
healthRouter.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      status: "ok",
      service: "tableturn-api",
      apiVersion: "1.0.0",
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString()
    }
  });
});