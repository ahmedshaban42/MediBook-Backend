import { Router } from "express";
const admin=Router()
import {
    confirmEmail,createDoctorAccount,BookingReview,findAppointmentDoctor,
    findAppointmentpatient,getAllAppointmentInday,uploadCoverPictureCloud,
    SearchForADoctorOrPatient,deleteCoverPictureCloud,uploadProfilePictureCloud,
    deleteProfilePictureCloud,getAdminProfile,listAdminDoctors,setDoctorStatus,reopenAppointment 
}from './services/admin.service.js'

import { errorHandler } from "../../Middleware/error-handeller.middleware.js";
import { authenticationMiddleware,authorizationMiddleware } from "../../Middleware/authentication.middleware.js";
import { MulterCloud } from "../../Middleware/cloudinary.Middleware.js";
import { allowExtentionns } from "../../constants/constants.js";
import {validationMW}from '../../Middleware/validation.middleware.js'
import {
    createDoctorSchema,bookingReviewSchema,confirmDoctorSchema,
    dayQuerySchema,emailQuerySchema,searchQuerySchema,doctorStatusSchema,appointmentIdParam
}from '../../Validators/more-schema.js'


admin.get('/profile',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('admin')),
    errorHandler(getAdminProfile)
)

admin.get('/doctors',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware(['admin'])),
    errorHandler(listAdminDoctors)
)

admin.patch('/doctor-status/:doctorId',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware(['admin'])),
    errorHandler(validationMW(doctorStatusSchema)),
    errorHandler(setDoctorStatus)
)

admin.post('/admin-create-doctor-account',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('admin')),
    errorHandler(validationMW(createDoctorSchema)),
    errorHandler(createDoctorAccount)
)

admin.put('/Booking-Review/:appointmentId',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('admin')),
    errorHandler(validationMW(bookingReviewSchema)),
    errorHandler(BookingReview)
)    

admin.patch('/reopen-appointment/:appointmentId',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware(['admin'])),
    errorHandler(validationMW(appointmentIdParam)),
    errorHandler(reopenAppointment)
)

admin.get('/findAppointmentDoctor',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('admin')),
    errorHandler(validationMW(emailQuerySchema)),
    errorHandler(findAppointmentDoctor)
)

admin.get('/findAppointmentpatient',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('admin')),
    errorHandler(validationMW(emailQuerySchema)),
    errorHandler(findAppointmentpatient)
)

admin.get('/getAllAppointmentInday',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('admin')),
    errorHandler(validationMW(dayQuerySchema)),
    errorHandler(getAllAppointmentInday)
)

admin.get('/Search-for-a-doctor-or-patient',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('admin')),
    errorHandler(validationMW(searchQuerySchema)),
    errorHandler(SearchForADoctorOrPatient)
)

admin.post('/confirm-doctor-account',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('admin')),
    errorHandler(validationMW(confirmDoctorSchema)),
    errorHandler(confirmEmail)
)

admin.post('/upload-profile-picture-cloud',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('admin')),
    MulterCloud(allowExtentionns).single('profile'),
    errorHandler(uploadProfilePictureCloud)
)

admin.post('/upload-cover-picture-cloud',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('admin')),
    MulterCloud(allowExtentionns).single('cover'),
    errorHandler(uploadCoverPictureCloud)
)


admin.delete('/delete-profile-picture-cloud',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('admin')),
    errorHandler(deleteProfilePictureCloud)
)


admin.delete('/delete-cover-picture-cloud',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('admin')),
    errorHandler(deleteCoverPictureCloud)
)
export default admin