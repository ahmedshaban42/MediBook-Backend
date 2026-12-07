import Joi from "joi";
import { bloodtype } from '../constants/constants.js'
import { nameField, emailField, phoneField, strongPassword, pastDate, otpField } from './common-validation-schema.js'

export const signUpSchema={
    body:Joi.object({
        patientName:nameField.required(),
        email:emailField.required(),
        DOB:pastDate.required(),
        gender:Joi.string().valid('male','female').required(),
        password:strongPassword.required(),
        phone:phoneField.required(),
        bloodtype:Joi.string().required().valid(...Object.values(bloodtype))
    })
}

export const confirmEmailSchema={
    body:Joi.object({ email:emailField.required(), otp:otpField.required() })
}

export const resendOtpSchema={
    body:Joi.object({ email:emailField.required() })
}

export const signInUserSchema={
    body:Joi.object({ email:emailField.required(), password:Joi.string().max(64).required() })
}

export const forgetpasswordSchema={
    body:Joi.object({ email:emailField.required() })
}

export const resetpasswordSchema={
    body:Joi.object({
        email:emailField.required(),
        otp:otpField.required(),
        newpassword:strongPassword.required(),
        confirmpassword:Joi.string().required().valid(Joi.ref('newpassword'))
            .messages({"any.only":"password and confirm password do not match"})
    })
}

export const signoutSchema={
    headers:Joi.object({
        accesstoken:Joi.required().messages({"any.required":"accesstoken is required"}),
        refreshtoken:Joi.required().messages({"any.required":"refreshtoken is required"}),
    }).unknown(true)
}