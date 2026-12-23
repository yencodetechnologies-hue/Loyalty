import dns from "node:dns";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

import http from "http";
import { Server } from "socket.io";
import { createApp } from "./app";
import { connectDb } from "./config/db";
import { env, assertProductionSecrets } from "./config/env";
import { seed } from "./seed";
import { startJobs } from "./jobs/maintenance";
import { setRealtimeEmitter } from "./services/notifications";
import { verifyAccessToken } from "./services/tokens";

async function main() {
  assertProductionSecrets();
  await connectDb();
  await seed();
  const app = createApp();
  const server = http.createServer(app);
  const io = new Server(server, {
    cors: { origin: env.corsOrigins, credentials: true },
  });
  io.use((socket, next) => {
    try {
      const token = String(socket.handshake.auth?.token ?? "");
      const payload = verifyAccessToken(token);
      socket.data.user = payload;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });
  io.on("connection", (socket) => {
    const user = socket.data.user as { sub: string; role: string; shopId?: string };
    if (user.role === "customer") socket.join(`customer:${user.sub}`);
    if (user.shopId) socket.join(`shop:${user.shopId}`);
  });
  setRealtimeEmitter((room, event, payload) => {
    io.to(room).emit(event, payload);
  });
  startJobs();
  server.listen(env.port, () => {
    console.log(`${env.appName} API listening on ${env.port}`);
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
