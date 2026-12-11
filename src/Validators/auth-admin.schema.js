
import Joi from "joi"
import { emailField } from "./common-validation-schema.js"

export const signInadminSchema={
    body:Joi.object({
        email:emailField.required(),
        password:Joi.string().max(64).required(),
    })
}