import { Router } from "express";
const MedicalHistory=Router()


import { errorHandler } from "../../Middleware/error-handeller.middleware.js";

import { authenticationMiddleware,authorizationMiddleware } from "../../Middleware/authentication.middleware.js";

import {
    createMedicalHistory,getMedicalHistoryforDoctorUsingId,getAllMedicalHistoryforDoctor,
    getMedicalHistoryforPatientUsingId,getAllMedicalHistoryforPatient,getMedicalHistoryForAdmin,
    updateMedicalHistory,downloadPrescription,deleteMedicalHistory 
}from './services/MedicalHistory.service.js'
import { checkConfirmedAppointment } from "../../Middleware/checkConfirmedAppointment.middleware.js";
import { validationMW } from "../../Middleware/validation.middleware.js";
import { medicalHistorySchema, medicalHistoryUpdateSchema, medicalHistoryIdParam } from
"../../Validators/more-schema.js";
//doctor
MedicalHistory.post('/create-medical-history/:appointment_id',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('doctor')),
    errorHandler(validationMW(medicalHistorySchema)),
    errorHandler(checkConfirmedAppointment()),
    errorHandler(createMedicalHistory)
)

MedicalHistory.get('/find-medical-history/:MedicalHistory_id',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('doctor')),
    errorHandler(validationMW(medicalHistoryIdParam)),
    errorHandler(getMedicalHistoryforDoctorUsingId)
)

MedicalHistory.get('/find-all-medical-history',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('doctor')),
    errorHandler(getAllMedicalHistoryforDoctor)
)
//patient

MedicalHistory.get('/patient-medical-history/:MedicalHistory_id',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('patient')),
    errorHandler(validationMW(medicalHistoryIdParam)),
    errorHandler(getMedicalHistoryforPatientUsingId)
)
MedicalHistory.get('/prescription-pdf/:MedicalHistory_id',
errorHandler(authenticationMiddleware()),
errorHandler(authorizationMiddleware('patient')),
errorHandler(validationMW(medicalHistoryIdParam)),
errorHandler(downloadPrescription)
)
MedicalHistory.get('/patient-All-medical-history',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('patient')),
    errorHandler(getAllMedicalHistoryforPatient)
)

MedicalHistory.get('/admin-medical-history',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('admin')),
    errorHandler(getMedicalHistoryForAdmin)
)
MedicalHistory.put('/update-medical-history/:MedicalHistoryid',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('doctor')),
    errorHandler(validationMW(medicalHistoryUpdateSchema)),
    errorHandler(updateMedicalHistory)
)

MedicalHistory.delete('/delete-medical-history/:MedicalHistory_id',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware(['admin'])),
    errorHandler(validationMW(medicalHistoryIdParam)),
    errorHandler(deleteMedicalHistory)
)

export default MedicalHistory