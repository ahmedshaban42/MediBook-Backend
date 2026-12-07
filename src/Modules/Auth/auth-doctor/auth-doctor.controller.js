import { Router } from "express";
const authDoctor=Router()
import {signInDoctor,signoutDoctor}from './services/authentication-doctor.service.js'
import { errorHandler } from '../../../Middleware/error-handeller.middleware.js'
import {validationMW}from '../../../Middleware/validation.middleware.js'
import {loginSchema}from '../../../Validators/more-schema.js'






authDoctor.post("/login-doctor",
    errorHandler(validationMW(loginSchema)),
    errorHandler(signInDoctor))
authDoctor.post('/signout-Doctor',errorHandler(signoutDoctor))


export default authDoctor