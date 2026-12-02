import { ErrorRequestHandler } from "express";
import { AppError } from "../utils/AppError";

export const globalErrorHandler: ErrorRequestHandler = (err, req, res, next) => {
  let statusCode = 500;
  let message = "Internal server error";

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (err?.code === "23505") {
    statusCode = 409;
    message = "Email already registered";
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
};