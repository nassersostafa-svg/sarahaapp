import User from "../model/user.model.js";
import { verifyAccessToken } from "../utils/token/index.js";
import { Token } from "../model/token.model.js";

const readToken = (req) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : header.trim();
    return token || null;
};

export const isAuth = async (req, res, next) => {
    try {
        const token = readToken(req);
        if (!token) {
            throw new Error("Access token is required", { cause: 401 });
        }
        const payload = verifyAccessToken(token);

        const blackListToken = await Token.findOne({ token, type: "access" });
        if (blackListToken) {
            throw new Error("Access token is invalid", { cause: 401 });
        }
        const userExist = await User.findById(payload.id);
        if (!userExist || userExist.deletedAt) {
            throw new Error("User not found", { cause: 404 });
        }
        if (userExist.credentialsUpdateAt > new Date(payload.iat * 1000)) {
            throw new Error("Token is invalid", { cause: 401 });
        }
        req.user = userExist;
        req.accessToken = token;
        return next();
    } catch (error) {
        return next(error);
    }
};

/** Attaches req.user when a valid token is present, but never rejects. */
export const maybeAuth = async (req, res, next) => {
    if (!readToken(req)) return next();
    try {
        const payload = verifyAccessToken(readToken(req));
        const userExist = await User.findById(payload.id);
        if (userExist && !userExist.deletedAt) req.user = userExist;
    } catch {
        // ignore: an anonymous visitor with a stale token is still anonymous
    }
    return next();
};

export { readToken };
