import { Router } from "express";
import * as auth from "./auth.servies.js";
import { asyncHandler } from "../../utils/error/index.js";
import { isValid } from "../../middleware/validition.middleware.js";
import { registerSchema, loginSchema, sendOtpSchema, verifyOtpSchema, refreshSchema, loginWithGoogleSchema, resetPasswordSchema } from "./auth.validator.js";
import { isAuth } from "../../middleware/auth.validition.js";
const router = Router();

router.post("/register", isValid(registerSchema), asyncHandler(auth.register));
router.post("/login", isValid(loginSchema), asyncHandler(auth.login));
router.post("/verifyOtp", isValid(verifyOtpSchema), asyncHandler(auth.verifyOtp));
router.post("/sendOtp", isValid(sendOtpSchema), asyncHandler(auth.sendOtp));
router.post("/refresh", isValid(refreshSchema), asyncHandler(auth.refresh));
router.post("/loginWithGoogle", isValid(loginWithGoogleSchema), asyncHandler(auth.loginWithGoogle));
router.patch("/resetPassword", isValid(resetPasswordSchema), asyncHandler(auth.resetPassword));
router.post("/logout", isAuth, asyncHandler(auth.logout));

export default router;
