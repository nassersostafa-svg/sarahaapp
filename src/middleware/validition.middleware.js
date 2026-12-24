import Joi from "joi";

export const isValid = (schema) => {
    return (req, res, next) => {
        const { error, value } = schema.validate(
            { ...req.body, ...req.file, ...req.params, ...req.query },
            { abortEarly: false, stripUnknown: true });
        if (error) {
            const errorMessage = error.details.map(detail => detail.message).join(", ");
            return next(new Error(errorMessage, { cause: 400 }));
        }
        if (value) req.validated = value;
        next();
    };
};
export const generalFeilds = {
    email: Joi.string().email(),
    password: Joi.string(),
    fullName: Joi.string(),
    phoneNumber: Joi.string().length(11),
    objectId: Joi.string().length(24).hex(),
    dob: Joi.date(),
    otp: Joi.alternatives().try(Joi.string().pattern(/^\d{6}$/), Joi.number()).messages({
        "alternatives.match": `"otp" must be the 6 digit code from the email`,
    }),
    rePassword: Joi.string().valid(Joi.ref('newPassword')),
};
