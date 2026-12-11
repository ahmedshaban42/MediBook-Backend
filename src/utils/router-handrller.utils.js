import usercontroller from '../Modules/user/user.controller.js'
import {globalhandelrMW} from '../Middleware/error-handeller.middleware.js'
import authUsercontroller from '../Modules/Auth/auth-user/auth-user.controller.js'

import authadmincontroller from '../Modules/Auth/auth-admin/auth-admin.controller.js'
import admincontroller from '../Modules/admin/admin.controller.js'


import authDoctorcontroller from '../Modules/Auth/auth-doctor/auth-doctor.controller.js'
import doctorcontroller from '../Modules/doctor/doctor.controller.js'

import MedicalHistoryController from '../Modules/MedicalHistory/MedicalHistory.controller.js'

import ratingController from '../Modules/rating/rating.controller.js'
import appointmentFileController from '../Modules/appointmentFile/appointmentFile.controller.js'

import {rateLimit}from 'express-rate-limit'


const authlimit=rateLimit({
    windowMs:15*60*1000,
    limit:30,
    standardHeaders:true,
    legacyHeaders:false,
    skipSuccessfulRequests:true,
    skip:(req)=>req.method==='OPTIONS',
    keyGenerator:(req)=>{
        const email=(req.body&&req.body.email)?String(req.body.email).toLowerCase().trim():''
        return email?`auth|${email}`:req.ip
    },
    message:{message:'too many attempts, try again later'},
})

const limit=rateLimit({
    windowMs:15*60*1000,
    limit:1000,
    standardHeaders:true,
    legacyHeaders:false,
    skip:(req)=>req.method==='OPTIONS',
    message:{message:'too many attempts, try again later'},
})
const routerhandellar=(app)=>{
    app.use(limit)

    app.use('/auth-admin',authlimit,authadmincontroller)
    app.use('/admin',admincontroller)


    app.use('/auth-doctor',authlimit,authDoctorcontroller)
    app.use('/doctor',doctorcontroller)


    app.use('/auth-user',authlimit,authUsercontroller)
    app.use('/user',usercontroller)

    app.use('/MedicalHistory',MedicalHistoryController)
    app.use('/Rating',ratingController)
    app.use('/AppointmentFiles',appointmentFileController)


    app.use((req,res)=>res.status(404).json({message:'route not found'}))

    app.use(globalhandelrMW)
}


export default routerhandellar