import { randomInt } from "crypto";

export const generateOtp = (expiredTime = 60 * 60 * 1000) => {
    const otp = String(randomInt(100000, 1000000));
    const otpExpire = Date.now() + expiredTime;
    return { otp, otpExpire };
};
