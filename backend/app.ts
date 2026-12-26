
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";

const app = express();

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

// Main route
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Welcome to TableTurn Backend API",
  });
});

// Health check
app.get("/api/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "TableTurn API is running successfully",
    status: "OK",
    timestamp: new Date().toISOString(),
  });
});

export default app;
