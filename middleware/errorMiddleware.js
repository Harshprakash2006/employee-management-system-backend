import { HTTP_STATUS } from "../utils/httpStatus.js";
import { MESSAGES } from "../utils/messages.js";

export function errorMiddleware(err, req, res, next) {
  console.error(err);

  if (err.name === "ValidationError") {
    return res.status(HTTP_STATUS.BAD_REQUEST).json({
      success: false,
      message: MESSAGES.VALIDATION_ERROR,
      errors: err.errors,
    });
  }

  if (err.name === "CastError") {
    return res.status(HTTP_STATUS.BAD_REQUEST).json({
      success: false,
      message: "Invalid ID format",
    });
  }

  res.status(err.statusCode || HTTP_STATUS.SERVER_ERROR).json({
    success: false,
    message: err.message || MESSAGES.SERVER_ERROR,
  });
}
