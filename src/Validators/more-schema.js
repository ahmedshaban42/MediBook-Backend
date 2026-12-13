import Joi from 'joi'
import { DateTime } from 'luxon'
import { fileTypes } from '../constants/constants.js'
import {
    idField, emailField, phoneField, nameField, strongPassword,
    otpField, textField, pastDate,idParamField
} from './common-validation-schema.js'

const apiDateTime = Joi.string().pattern(/^\d{2}-\d{2}-\d{4} \d{2}:\d{2} (AM|PM)$/i)
    .messages({ 'string.pattern.base': 'use dd-MM-yyyy hh:mm AM|PM' })

const zoneField = Joi.string().max(64).custom((v, h) =>
    DateTime.now().setZone(v).isValid ? v : h.message('timezone must be a valid IANA timezone'))

// login: للدكتور والأدمن 
export const loginSchema = { body: Joi.object({
    email: emailField.required(),
    password: Joi.string().max(64).required()
}) }

// POST /user/Appointment-Booking
export const bookingSchema = { body: Joi.object({
    doctor_id: idField,
    dateTime: apiDateTime.required(),
    timezone: zoneField.required(),
    appointmenttype: Joi.string().valid('video', 'in_person')
}) }

// PUT /doctor/update-password
export const doctorPasswordSchema = { body: Joi.object({
    oldpassword: Joi.string().max(64).required(),
    newpassword: strongPassword.required(),
    confirmpassword: Joi.string().valid(Joi.ref('newpassword')).required()
}) }

// PUT /doctor/update-profile-data
export const doctorProfileSchema = { body: Joi.object({
    doctorName: nameField,
    phone: phoneField,
    DOB: pastDate,
    specialization: Joi.string().trim().max(100),
    experienceYears: Joi.number().integer().min(0).max(50)
}).min(1) }

// POST /admin/admin-create-doctor-account
export const createDoctorSchema = { body: Joi.object({
    doctorName: nameField.required(),
    email: emailField.required(),
    password: strongPassword.required(),
    phone: phoneField.required(),
    specialization: Joi.string().trim().max(100).required(),
    experienceYears: Joi.number().integer().min(0).max(50).required(),
    DOB: pastDate.required(),
    gender: Joi.string().valid('male', 'female').required()
}) }

// POST /admin/confirm-doctor-account
export const confirmDoctorSchema = { body: Joi.object({
    email: emailField.required(), otp: otpField.required()
}) }

export const doctorStatusSchema = {
    params: Joi.object({ doctorId: idParamField }),
    body: Joi.object({ isActive: Joi.boolean().strict().required() })
}

// PUT /admin/Booking-Review/:appointmentId  
export const bookingReviewSchema = {
    params: Joi.object({ appointmentId: idParamField }),
    body: Joi.object({
        states: Joi.string().valid('confirmed', 'canceld').required(),
        message: Joi.string().trim().max(500).allow('').optional()
    })
}

// POST /MedicalHistory/create-medical-history/:appointment_id
const listField = Joi.array().items(Joi.string().trim().max(200)).max(30)
export const medicalHistorySchema = {
    params: Joi.object({ appointment_id: idParamField }),
    body: Joi.object({
        notes: textField(5000).required(),
        diagnosis: textField(2000).required(),
        medications: listField.default([]),
        requestedTests: listField.default([])
    })
}

// PUT /MedicalHistory/update-medical-history/:MedicalHistoryid
export const medicalHistoryUpdateSchema = {
    params: Joi.object({ MedicalHistoryid: idParamField }),
    body: Joi.object({
        notes: textField(5000),
        diagnosis: textField(2000),
        medications: listField,
        requestedTests: listField
    }).min(1)
}

// POST /Rating/add-rating/:doctor_id
export const ratingSchema = {
    params: Joi.object({ doctor_id: idParamField }),
    body: Joi.object({
        rating: Joi.number().integer().min(1).max(5).required(),
        comment: textField(1000).allow('').optional()
    })
}

// POST /AppointmentFiles/upload-files-to-appoiment (بعد multer)
export const appointmentFileSchema = { body: Joi.object({
    Appointmentid: idParamField,
    fileType: Joi.string().valid(...Object.values(fileTypes)).default('other')
}) }

// الـ params والـ query
export const appointmentIdParam = { params: Joi.object({ appointmentId: idParamField }) }
export const doctorIdParam = { params: Joi.object({ doctorid: idParamField }) }
export const ratingIdParam = { params: Joi.object({ ratingid: idParamField }) }
export const medicalHistoryIdParam = { params: Joi.object({ MedicalHistory_id: idParamField }) }

export const dayQuerySchema = { query: Joi.object({
    dateTime: Joi.string().pattern(/^\d{4}-\d{2}-\d{2}$/).required()
}) }

export const emailQuerySchema = { query: Joi.object({ email: emailField.required() }) }

export const searchQuerySchema = { query: Joi.object({
    query: Joi.string().trim().min(2).max(100).required(),
    role: Joi.string().valid('doctor', 'Patient').required()
}) }
