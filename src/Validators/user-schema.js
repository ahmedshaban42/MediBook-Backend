import Joi from "joi";
import {bloodtype}from '../constants/constants.js'
import { DateTime } from "luxon";
import { nameField, emailField, phoneField, strongPassword, pastDate } from './common-validation-schema.js'
export const updateprofiledataSchema={
    body:Joi.object({
        patientName:nameField,
        newemail:emailField,
        currentPassword:Joi.string().max(64),
        phone:phoneField,
        DOB:pastDate,
        bloodtype:Joi.string().valid(...Object.values(bloodtype))
    }).min(1)
        .with('newemail','currentPassword')
        .messages({'object.with':'currentPassword is required to change the email'})
}

export const updatepasswordSchema={
    body:Joi.object({
        oldpassword:Joi.string().max(64).required(),
        newpassword:strongPassword.required(),
        confirmpassword:Joi.string().required().valid(Joi.ref('newpassword'))
            .messages({"any.only":"new Password and confirm New Password is not match"}),
    })
}


export const AppointmentBookingSchema={
    body:Joi.object({

        doctor_id:Joi.string()
        .required()
        .messages({
            'any.required': 'doctor_id is required',
            'number.base': 'doctor_id must be a number'
        }),

        dateTime:Joi.string()
        .required()
        .custom((value, helpers) => {
            const dt = DateTime.fromFormat(value, 'dd-MM-yyyy hh:mm a');
            if (!dt.isValid) {
                return helpers.message('dateTime must be in the format dd-MM-yyyy hh:mm a');
            }
            return value;
        }),

        timezone:Joi.string()
        .required()
        .custom((value,helpers)=>{
            const dt=DateTime.now().setZone(value)
            if(!dt.isValid){
                return helpers.message('timezone must be a valid IANA timezone');
            }
            return value;
        })
    })
}


export const ModifyBookingDateSchema={
    body:Joi.object({

        appointmentid:Joi.number()
        .integer()
        .positive()
        .required()
        .messages({
            'any.required': 'appointmentid is required',
            'number.base': 'appointmentid must be a number'
        }),

        newDateTime:Joi.string()
        .required()
        .custom((value, helpers) => {
            const dt = DateTime.fromFormat(value, 'dd-MM-yyyy hh:mm a');
            if (!dt.isValid) {
                return helpers.message('newDateTime must be in the format dd-MM-yyyy hh:mm a');
            }
            return value;
        }),

        timezone:Joi.string()
        .required()
        .custom((value,helpers)=>{
            const dt=DateTime.now().setZone(value)
            if(!dt.isValid){
                return helpers.message('timezone must be a valid IANA timezone');
            }
            return value;
        })
    })
}


export const CancellationSchema={
    body:Joi.object({
        appointmentid:Joi.number()
        .integer()
        .positive()
        .required()
        .messages({
            'any.required': 'appointmentid is required',
            'number.base': 'appointmentid must be a number'
        }),
    })
}
