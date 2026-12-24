import { generateRefreshToken, generateToken, verifyRefreshToken } from "../token/index.js";
import { Token } from "../../model/token.model.js";
import { discardTemp } from "../storage/index.js";
import config from "../../config/index.js";

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

export const notFound = (req, res) => {
  res.status(404).json({ message: `Cannot ${req.method} ${req.originalUrl}`, success: false });
};

const discardUploads = async (req) => {
  await discardTemp(req.file);
  if (Array.isArray(req.files)) {
    for (const file of req.files) await discardTemp(file);
  }
};

export const globalErrorHandler = async (err, req, res, next) => {
  await discardUploads(req);

  if (res.headersSent) return next(err);

  // Expired access token: rotate it if the caller sent a valid refresh token.
  if (err?.message === "jwt expired") {
    const refreshToken =
      req.headers["x-refresh-token"] ||
      req.headers.refreshtoken ||
      req.body?.refreshToken ||
      null;
    if (!refreshToken) {
      return res.status(401).json({ message: "Access token expired", success: false });
    }
    try {
      const payload = verifyRefreshToken(refreshToken);
      const stored = await Token.findOneAndDelete({ token: refreshToken, type: "refresh" });
      if (!stored) {
        return res.status(401).json({ message: "Refresh token is invalid", success: false });
      }
      const accessToken = generateToken({ id: payload.id });
      const newRefreshToken = generateRefreshToken({ id: payload.id });
      await Token.create({ token: newRefreshToken, user: payload.id, type: "refresh" });
      return res.status(200).json({
        message: "Session refreshed",
        success: true,
        data: { accessToken, refreshToken: newRefreshToken },
      });
    } catch {
      return res.status(401).json({ message: "Refresh token is invalid", success: false });
    }
  }

  if (err?.name === "ValidationError") {
    const message = Object.values(err.errors || {})
      .map((item) => item.message)
      .join(", ");
    return res.status(400).json({ message: message || "Invalid data", success: false });
  }

  if (err?.code === 11000) {
    return res.status(409).json({ message: "That value is already taken", success: false });
  }

  if (err?.name === "CastError") {
    return res.status(400).json({ message: `Invalid ${err.path}`, success: false });
  }

  const status = Number(err?.cause) || Number(err?.status) || 500;
  if (status >= 500) console.error(err);

  return res.status(status).json({
    message:
      status >= 500 && config.isProduction ? "Something went wrong" : err?.message || "Internal Server Error",
    success: false,
  });
};
