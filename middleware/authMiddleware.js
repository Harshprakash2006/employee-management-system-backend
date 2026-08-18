import jwt from "jsonwebtoken";
import { HTTP_STATUS } from "../utils/httpStatus.js";
import { MESSAGES } from "../utils/messages.js";
import { sendError } from "../utils/responseHandler.js";

// Verifies the JWT stored in the HTTP-only cookie
export function verifyToken(req, res, next) {
  const token = req.cookies?.token;

  if (!token) {
    return sendError(res, HTTP_STATUS.UNAUTHORIZED, MESSAGES.UNAUTHORIZED);
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload; // { id, role }
    next();
  } catch (err) {
    return sendError(res, HTTP_STATUS.UNAUTHORIZED, MESSAGES.UNAUTHORIZED);
  }
}

// Restricts a route to admin-only access. Must run after verifyToken.
export function requireAdmin(req, res, next) {
  if (req.user?.role !== "admin") {
    return sendError(res, HTTP_STATUS.FORBIDDEN, MESSAGES.FORBIDDEN);
  }
  next();
}