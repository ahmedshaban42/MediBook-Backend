import Joi from 'joi'

export const idField = Joi.number().integer().positive().required().strict()

export const idParamField = Joi.number().integer().positive().required()

export const emailField = Joi.string().trim().lowercase().max(254)
    .email({ tlds: { allow: false } })

export const phoneField = Joi.string().trim().pattern(/^\+?\d{10,15}$/)
    .messages({ 'string.pattern.base': 'phone must be 10-15 digits, optional +' })

export const nameField = Joi.string().trim().min(2).max(100)

export const strongPassword = Joi.string().min(8).max(64)
    .pattern(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).+$/)
    .messages({ 'string.pattern.base': 'password needs upper, lower, a number and a symbol' })

export const otpField = Joi.string().pattern(/^\d{6}$/)
    .messages({ 'string.pattern.base': 'otp must be 6 digits' })

export const textField = (max = 2000) => Joi.string().trim().max(max)

export const pastDate = Joi.date().min('1900-01-01').max('now')