import jwt from "jsonwebtoken";
import config from "../../config/index.js";

export const generateToken = (payload) =>
  jwt.sign(payload, config.jwtSecret, { expiresIn: config.accessTokenTtl });

export const generateRefreshToken = (payload) =>
  jwt.sign(payload, config.jwtRefreshSecret, { expiresIn: config.refreshTokenTtl });

export const verifyRefreshToken = (token) => jwt.verify(token, config.jwtRefreshSecret);

export const verifyAccessToken = (token) => jwt.verify(token, config.jwtSecret);
