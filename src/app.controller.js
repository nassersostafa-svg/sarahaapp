import * as modules from "./module/index.js";
import { globalErrorHandler, notFound } from "./utils/error/index.js";
import { rateLimit } from "express-rate-limit";
import cors from "cors";
import config from "./config/index.js";
import { isDbReady } from "./db/connection.js";

const bootstrap = async (app, express) => {
    const limiter = rateLimit({
        windowMs: 60 * 1000,
        limit: 120,
        standardHeaders: "draft-7",
        legacyHeaders: false,
        message: "Too many requests from this IP, please try again after 1 minute",
        handler: (req, res, next, options) => {
            next(new Error(options.message, { cause: 429 }));
        },
    });

    const allowed = (origin) =>
        !origin ||
        origin === config.clientUrl ||
        /^http:\/\/localhost:\d+$/.test(origin) ||
        /^http:\/\/127\.0\.0\.1:\d+$/.test(origin);

    app.use(cors({
        origin: (origin, cb) =>
            allowed(origin) ? cb(null, true) : cb(new Error("Origin not allowed", { cause: 403 })),
        methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization", "X-Refresh-Token"],
    }));

    app.use(limiter);
    app.use(express.json({ limit: "1mb" }));
    app.use(express.urlencoded({ extended: true }));

    // Uploaded files are public by design (avatars and message images), served
    // from uploads/ under /uploads/<folder>/<file>.
    app.use("/uploads", express.static(config.uploadDir, { index: false, maxAge: "1h" }));

    app.get("/health", (req, res) => {
        res.json({ status: "ok", db: isDbReady() ? "up" : "down" });
    });

    app.use("/auth", modules.authrouter);
    app.use("/user", modules.userRouter);
    app.use("/message", modules.messageRouter);

    app.use(notFound);
    app.use(globalErrorHandler);
};

export default bootstrap;
