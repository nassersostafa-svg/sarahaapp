import { Router } from "express";
import { fileupload } from "../../utils/multer/multer.local.js";
import { fileValidationMiddleware } from "../../middleware/file.validition.js";
import { isValid } from "../../middleware/validition.middleware.js";
import { sendMessageSchema, getMessagesSchema } from "./message.validition.js";
import { asyncHandler } from "../../utils/error/index.js";
import * as message from "./message.servies.js";
import { isAuth, maybeAuth } from "../../middleware/auth.validition.js";

const router = Router();

// Anyone can send. A signed-in sender is recorded privately; a visitor is not.
router.post("/:receiver", maybeAuth, fileupload().array("attachments", 10),
    fileValidationMiddleware, isValid(sendMessageSchema), asyncHandler(message.sendMessage));

router.post("/:receiver/sender", isAuth, fileupload().array("attachments", 10),
    fileValidationMiddleware, isValid(sendMessageSchema), asyncHandler(message.sendMessage));

router.get("/", isAuth, asyncHandler(message.getInbox));

router.get("/:id", isAuth, isValid(getMessagesSchema), asyncHandler(message.getMessages));

export default router;
