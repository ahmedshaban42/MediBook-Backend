import { Router } from "express";
const rating=Router()

import { errorHandler } from "../../Middleware/error-handeller.middleware.js";

import { authenticationMiddleware,authorizationMiddleware } from "../../Middleware/authentication.middleware.js";


import {addRatind , getDoctorRating , getAllRatings , deleteRating , getMyRatings}from './services/rating.service.js'

import { roles } from "../../constants/constants.js";
import {validationMW}from '../../Middleware/validation.middleware.js'
import {ratingSchema , doctorIdParam , ratingIdParam}from '../../Validators/more-schema.js'


rating.post('/add-rating/:doctor_id',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('patient')),
    errorHandler(validationMW(ratingSchema)),
    errorHandler(addRatind)
)

rating.get('/get-all-rating-doctor/:doctorid',
    errorHandler(validationMW(doctorIdParam)),
    errorHandler(getDoctorRating)
)

rating.get('/get-all-rating',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('admin')),
    errorHandler(getAllRatings)
)

rating.delete('/delete-rating/:ratingid',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware([roles.Admin,roles.PATIENT])),
    errorHandler(validationMW(ratingIdParam)),
    errorHandler(deleteRating)
)

rating.get('/my-ratings',
    errorHandler(authenticationMiddleware()),
    errorHandler(authorizationMiddleware('patient')),
    errorHandler(getMyRatings)
)

export default rating