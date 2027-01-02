import "dotenv/config";
import { createServer } from "node:http";
import { Server } from "socket.io";
import app from "./app";
import { prisma } from "./db";

const port = Number(process.env.PORT ?? 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be between 1 and 65535.");
const server = createServer(app);
const origins = (process.env.CORS_ORIGIN ?? "http://localhost:5173").split(",").map(v => v.trim());
const io = new Server(server, { cors: { origin: origins, credentials: true }, transports: ["websocket", "polling"] });
io.on("connection", socket => {
  // Room subscription is intentionally not exposed to unauthenticated clients.
  socket.disconnect(true);
});
server.listen(port, () => console.log(`TableTurn API listening on port ${port}`));
async function shutdown(signal: string) {
  console.log(`${signal} received; shutting down.`);
  io.close();
  server.close(async () => { await prisma.$disconnect(); process.exit(0); });
}
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
