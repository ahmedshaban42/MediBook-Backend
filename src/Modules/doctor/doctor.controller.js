import { Router } from "express";
const doctor=Router()

import {
    getAllDoctors,updateprofiledata,updatepassword,
    completeAppointment,getAllAppointmentInday,getDoctorProfile}from './services/doctor.service.js'

import { errorHandler } from "../../Middleware/error-handeller.middleware.js";

import { authenticationMiddleware,authorizationMiddleware } from "../../Middleware/authentication.middleware.js";


import {validationMW}from '../../Middleware/validation.middleware.js'
import {doctorPasswordSchema,doctorProfileSchema,appointmentIdParam,dayQuerySchema}from '../../Validators/more-schema.js'


doctor.get('/profile',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('doctor')),
    errorHandler(getDoctorProfile)
)

doctor.get('/doctors',
    errorHandler(getAllDoctors)
)



doctor.put('/update-profile-data',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('doctor')),
    errorHandler(validationMW(doctorProfileSchema)),
    errorHandler(updateprofiledata)
)

doctor.put('/update-password',     
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('doctor')),
    errorHandler(validationMW(doctorPasswordSchema)),
    errorHandler(updatepassword)
)

doctor.patch('/completed-appointmentStatus/:appointmentId',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('doctor')),
    errorHandler(validationMW(appointmentIdParam)),
    errorHandler(completeAppointment)
)

doctor.get('/get-All-Appointment-In-day',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('doctor')),
    errorHandler(validationMW(dayQuerySchema)),
    errorHandler(getAllAppointmentInday)
)




export default doctor