import User from "../../model/user.model.js";
import { sendEmail } from "../../utils/email/index.js";
import { generateOtp } from "../../utils/otp/index.js";
import { generateToken, generateRefreshToken, verifyRefreshToken } from "../../utils/token/index.js";
import { OAuth2Client } from "google-auth-library";
import { hashPassword, comparePassword } from "../../utils/hash/index.js";
import { Token } from "../../model/token.model.js";
import config from "../../config/index.js";

const OTP_TTL_MS = 60 * 60 * 1000;

/** With no SMTP account configured, the code is logged (and returned in dev)
 *  so the signup and reset flows are still walkable on a fresh clone. */
const exposeDevCode = () => !config.mail.configured && !config.isProduction;

const issueSession = async (user) => {
    const accessToken = generateToken({ id: user._id });
    const refreshToken = generateRefreshToken({ id: user._id });
    await Token.create({ token: refreshToken, user: user._id, type: "refresh" });
    return { accessToken, refreshToken };
};

const findByIdentifier = (email, phoneNumber) => {
    const query = [];
    if (email) query.push({ email });
    if (phoneNumber) query.push({ phoneNumber });
    if (!query.length) return null;
    return User.findOne({ $or: query, deletedAt: { $exists: false } });
};

const otpEmail = (code) => `
  <div style="font-family:system-ui,sans-serif;line-height:1.6">
    <p>Your Saraha verification code is:</p>
    <p style="font-size:28px;letter-spacing:6px;font-weight:700">${code}</p>
    <p>The code expires in one hour. If you did not ask for it, ignore this email.</p>
  </div>`;

export const register = async (req, res) => {
    const { fullName, email, password, phoneNumber, dob } = req.body;

    const userExist = await findByIdentifier(email, phoneNumber);
    if (userExist) {
        throw new Error("An account with these details already exists", { cause: 409 });
    }

    const hashedPassword = await hashPassword(password);
    const user = new User({
        fullName,
        email,
        password: hashedPassword,
        phoneNumber,
        dob,
    });

    const { otp, otpExpire } = generateOtp(OTP_TTL_MS);
    user.otp = otp;
    user.otpExpiry = new Date(otpExpire);

    await user.save();

    await sendEmail({
        to: email,
        subject: "Your Saraha verification code",
        html: otpEmail(otp),
        text: `Your Saraha verification code is ${otp}`,
    });
    if (!config.mail.configured) {
        console.log(`[auth] verification code for ${email}: ${otp}`);
    }

    return res.status(201).json({
        message: "Account created. Check your email for the verification code.",
        success: true,
        data: {
            email,
            requiresVerification: true,
            ...(exposeDevCode() ? { devOtp: otp } : {}),
        },
    });
};

export const login = async (req, res) => {
    const { email, password, phoneNumber } = req.body;

    const userExist = await findByIdentifier(email, phoneNumber);
    if (!userExist) {
        throw new Error("Invalid credentials", { cause: 401 });
    }

    const isPasswordMatched = await comparePassword(password, userExist.password || "");
    if (!isPasswordMatched) {
        throw new Error("Invalid credentials", { cause: 401 });
    }

    if (!userExist.isVerified) {
        throw new Error("Please verify your email before signing in", { cause: 403 });
    }

    const tokens = await issueSession(userExist);
    return res.status(200).json({ message: "User logged in successfully", success: true, data: tokens });
};

export const verifyOtp = async (req, res) => {
    const { email } = req.body;
    const code = String(req.body.otp ?? "").trim();

    const userExist = await User.findOne({ email });
    if (!userExist) {
        throw new Error("Invalid or expired code", { cause: 400 });
    }
    if (userExist.isVerified) {
        const tokens = await issueSession(userExist);
        return res.status(200).json({ message: "Email already verified", success: true, data: tokens });
    }
    if (userExist.otp !== code || !userExist.otpExpiry || userExist.otpExpiry < new Date()) {
        throw new Error("Invalid or expired code", { cause: 400 });
    }

    userExist.isVerified = true;
    userExist.otp = undefined;
    userExist.otpExpiry = undefined;
    await userExist.save();

    const tokens = await issueSession(userExist);
    return res.status(200).json({ message: "Email verified", success: true, data: tokens });
};

export const sendOtp = async (req, res) => {
    const { email } = req.body;

    const userExist = await User.findOne({ email, deletedAt: { $exists: false } });
    if (!userExist) {
        throw new Error("User not found", { cause: 404 });
    }

    const { otp, otpExpire } = generateOtp(OTP_TTL_MS);
    userExist.otp = otp;
    userExist.otpExpiry = new Date(otpExpire);
    await userExist.save();

    await sendEmail({
        to: email,
        subject: "Your Saraha code",
        html: otpEmail(otp),
        text: `Your Saraha code is ${otp}`,
    });
    if (!config.mail.configured) {
        console.log(`[auth] code for ${email}: ${otp}`);
    }

    return res.status(200).json({
        message: "Code sent",
        success: true,
        data: { email, ...(exposeDevCode() ? { devOtp: otp } : {}) },
    });
};

export const refresh = async (req, res) => {
    const token = req.body.refreshToken || req.body.token;
    if (!token) {
        throw new Error("Refresh token is required", { cause: 401 });
    }

    let payload;
    try {
        payload = verifyRefreshToken(token);
    } catch {
        throw new Error("Refresh token is invalid", { cause: 401 });
    }

    const stored = await Token.findOneAndDelete({ token, type: "refresh" });
    if (!stored) {
        throw new Error("Refresh token is invalid", { cause: 401 });
    }

    const userExist = await User.findById(payload.id);
    if (!userExist || userExist.deletedAt) {
        throw new Error("User not found", { cause: 404 });
    }

    const tokens = await issueSession(userExist);
    return res.status(200).json({ message: "Session refreshed", success: true, data: tokens });
};

export const loginWithGoogle = async (req, res) => {
    if (!config.googleClientId) {
        throw new Error("Google sign-in is not configured on this server", { cause: 503 });
    }

    const { idToken } = req.body;
    const client = new OAuth2Client(config.googleClientId);
    const ticket = await client.verifyIdToken({ idToken });
    const payload = ticket.getPayload();
    if (!payload?.email) {
        throw new Error("Google did not return an email address", { cause: 400 });
    }

    let userExist = await User.findOne({ email: payload.email });
    if (!userExist) {
        userExist = await User.create({
            fullName: payload.name || payload.email.split("@")[0],
            email: payload.email,
            isVerified: true,
            userAgent: "google",
        });
    }

    const tokens = await issueSession(userExist);
    return res.status(200).json({ message: "User logged in successfully", success: true, data: tokens });
};

export const resetPassword = async (req, res) => {
    const { email, newPassword, rePassword } = req.body;
    const code = String(req.body.otp ?? "").trim();

    if (newPassword !== rePassword) {
        throw new Error("Passwords do not match", { cause: 400 });
    }

    const userExist = await User.findOne({ email });
    if (!userExist) {
        throw new Error("Invalid or expired code", { cause: 400 });
    }
    if (userExist.otp !== code || !userExist.otpExpiry || userExist.otpExpiry < new Date()) {
        throw new Error("Invalid or expired code", { cause: 400 });
    }

    userExist.password = await hashPassword(newPassword);
    userExist.credentialsUpdateAt = new Date();
    userExist.otp = undefined;
    userExist.otpExpiry = undefined;
    userExist.isVerified = true;
    await userExist.save();

    await Token.deleteMany({ user: userExist._id, type: "refresh" });

    return res.status(200).json({ message: "Password reset successfully", success: true });
};

export const logout = async (req, res) => {
    const token = req.accessToken;
    if (!token) {
        throw new Error("Access token is required", { cause: 401 });
    }
    await Token.create({ token, type: "access", user: req.user._id });
    return res.status(200).json({ message: "User logged out successfully", success: true });
};
