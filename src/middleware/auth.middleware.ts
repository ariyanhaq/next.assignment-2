import { RequestHandler, Request, Response, NextFunction } from "express";
import { jwtHelpers } from "../utils/jwtHelpers";
import { JwtPayload } from "jsonwebtoken";
import { AppError } from "../utils/AppError";

const verifyToken: RequestHandler = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    throw new AppError(401, "Access denied! Token not found!");
  }

  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7).trim()
    : authHeader.trim();

  if (!token) {
    throw new AppError(401, "Access denied! Token not found!");
  }

  try {
    const decoded = jwtHelpers.verifyToken(token);
    req.user = decoded as JwtPayload;
    next();
  } catch (error) {
    throw new AppError(401, "Invalid or expired token!");
  }
};

const authorizedRoles = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new AppError(403, "Forbidden! You don't have access!");
    }
    next();
  };
};

export const authMiddleware = {
  verifyToken,
  authorizedRoles,
};
