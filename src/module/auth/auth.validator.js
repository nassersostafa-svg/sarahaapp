import Joi from "joi";
import { generalFeilds } from "../../middleware/validition.middleware.js";

export const registerSchema = Joi.object({
    fullName: Joi.string().min(2).max(60).required(),

    email: generalFeilds.email.required(),

    phoneNumber: Joi.string()
        .pattern(/^[0-9]{10,15}$/)
        .messages({
            "string.pattern.base": `"phoneNumber" must be a valid phone number.`,
        }),

    password: Joi.string()
        .pattern(new RegExp("^[\\S]{8,}$"))
        .required()
        .messages({
            "string.pattern.base": `"password" must be at least 8 characters and not contain spaces.`,
        }).required(),

    dob: generalFeilds.dob,
}).required();

export const loginSchema = Joi.object({
    email: generalFeilds.email,
    phoneNumber: generalFeilds.phoneNumber,
    password: generalFeilds.password.required(),
}).or("email", "phoneNumber").required();

export const verifyOtpSchema = Joi.object({
    email: generalFeilds.email.required(),
    otp: generalFeilds.otp.required(),
}).required();

export const sendOtpSchema = Joi.object({
    email: generalFeilds.email.required(),
}).required();

export const refreshSchema = Joi.object({
    token: Joi.string(),
    refreshToken: Joi.string(),
}).or("token", "refreshToken").required();

export const loginWithGoogleSchema = Joi.object({
    idToken: Joi.string().required(),
}).required();

export const resetPasswordSchema = Joi.object({
    email: generalFeilds.email.required(),
    otp: generalFeilds.otp.required(),
    newPassword: generalFeilds.password
        .pattern(new RegExp("^[\\S]{8,}$"))
        .required()
        .messages({
            "string.pattern.base": `"newPassword" must be at least 8 characters and not contain spaces.`,
        }),
    rePassword: generalFeilds.rePassword.required(),
}).required();
