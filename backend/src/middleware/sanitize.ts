import { NextFunction, Request, Response } from "express";

function sanitizeValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sanitizeValue);
  if (value && typeof value === "object") {
    const input = value as Record<string, unknown>;
    for (const key of Object.keys(input)) {
      if (key.startsWith("$") || key.includes(".")) {
        delete input[key];
        continue;
      }
      input[key] = sanitizeValue(input[key]);
    }
  }
  return value;
}

export function sanitizeRequest(req: Request, _res: Response, next: NextFunction) {
  if (req.body) sanitizeValue(req.body);
  if (req.params) sanitizeValue(req.params);
  if (req.query) sanitizeValue(req.query);
  next();
}
