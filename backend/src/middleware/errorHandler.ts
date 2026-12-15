import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/errors";

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.status).json({
      success: false,
      error: { message: err.message, code: err.code, details: err.details },
    });
  }
  const anyErr = err as { name?: string; code?: number; message?: string };
  if (anyErr?.name === "TokenExpiredError" || anyErr?.name === "JsonWebTokenError") {
    return res.status(401).json({ success: false, error: { message: "Invalid or expired token", code: "UNAUTHORIZED" } });
  }
  if (anyErr?.code === 11000) {
    return res.status(409).json({ success: false, error: { message: "Duplicate record", code: "CONFLICT" } });
  }
  console.error(err);
  return res.status(500).json({
    success: false,
    error: { message: "Internal server error", code: "INTERNAL" },
  });
}

export function notFoundHandler(_req: Request, res: Response) {
  res.status(404).json({ success: false, error: { message: "Route not found", code: "NOT_FOUND" } });
}
