import express from "express";
import helmet from "helmet";
import cors from "cors";
import path from "path";
import rateLimit from "express-rate-limit";
import { sanitizeRequest } from "./middleware/sanitize";
import { env } from "./config/env";
import routes from "./routes";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(
    cors({
      origin: env.corsOrigins,
      credentials: true,
    })
  );
  app.use(express.json({
    limit: "1mb",
    verify: (req, _res, buffer) => {
      if ((req.url ?? "").startsWith("/api/payments/razorpay/webhook")) {
        (req as typeof req & { rawBody?: Buffer }).rawBody = Buffer.from(buffer);
      }
    },
  }));
  app.use(express.urlencoded({ extended: true }));
  app.use(sanitizeRequest);
  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      max: env.isTest ? 5000 : 180,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );
  app.use("/uploads", express.static(path.resolve(process.cwd(), env.uploadDir)));
  app.use("/api", routes);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
