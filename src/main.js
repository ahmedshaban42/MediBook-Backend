import "./config/env.js";
import express from 'express'
import { connection } from './DB/conection.js'
import cors from "cors"
import helmet from "helmet";
import routerhandellar from './utils/router-handrller.utils.js'
import patientModel from './DB/models/patient.model.js'
import doctormodel from './DB/models/doctors.model.js'
import adminModel from './DB/models/admin.model.js'
import appointmentModel from './DB/models/appointment.model.js'
import MedicalHistoryModel from './DB/models/MedicalHistory.model.js'
import ratingModel from './DB/models/ratings.model.js'
import appointmentFileModel from './DB/models/appointmentFile.models.js'
import blacklistmodel from './DB/models/blacklist.model.js'
import { Op } from 'sequelize'


const whitList = (process.env.FRONTEND_ORIGIN || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)

if (whitList.length === 0) {
    console.error('FRONTEND_ORIGIN is not set: every browser request will be blocked by CORS')
}
const corsOptions={
    origin:function(origin,callback){
        if(!origin || whitList.includes(origin)){
            callback(null,true)
        }else{
            console.log(`Blocked CORS request from: ${origin}`);
            callback(null,false);
        }
    }
}

const bootstrab=()=>{
    const app=express()
    app.set('trust proxy',1)
    app.disable('x-powered-by')
    app.use(helmet())
    const port=process.env.PORT


    connection().catch((error) => {
        console.error('Database connection failed, stopping:', error.message)
        process.exit(1)
    })
    
    
    patientModel
    doctormodel
    adminModel
    appointmentModel
    MedicalHistoryModel
    ratingModel
    appointmentFileModel

    app.use(express.json())
    app.use(cors(corsOptions))

    routerhandellar(app)



    const cleanupBlacklist = async () => {
        try {
            const removed = await blacklistmodel.destroy({
                where: { expirydata: { [Op.lt]: String(Math.floor(Date.now() / 1000)) } }
            })
            if (removed) console.log(`blacklist cleanup: removed ${removed} expired token(s)`)
        } catch (error) {
            console.error('blacklist cleanup failed:', error.message)
        }
    }
    cleanupBlacklist()
    setInterval(cleanupBlacklist, 60 * 60 * 1000)
    
    app.listen(process.env.PORT,()=>{
        console.log(`server work in port ${port} successfuly` )
    })
}
export default bootstrab