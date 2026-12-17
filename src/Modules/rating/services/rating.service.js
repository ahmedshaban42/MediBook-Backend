import doctormodel from "../../../DB/models/doctors.model.js"
import patientModel from "../../../DB/models/patient.model.js"
import ratingModel from "../../../DB/models/ratings.model.js"
import appointmentModel from "../../../DB/models/appointment.model.js"
import {appointmentStatus}from '../../../constants/constants.js'
import {col, fn,Transaction}from 'sequelize'
import { sequelizeconfig } from "../../../DB/conection.js"

// Lock the doctor before changing any rating for that doctor. READ COMMITTED
// lets the AVG see ratings committed by the previous writer while we waited.
const withRatingTransaction=(work)=>sequelizeconfig.transaction(
    {isolationLevel:Transaction.ISOLATION_LEVELS.READ_COMMITTED},
    work
)

const lockDoctor=(doctorId,transaction)=>doctormodel.findByPk(doctorId,{
    attributes:['id'],
    transaction,
    lock:transaction.LOCK.UPDATE
})

const refreshAverageRating=async(doctorId,transaction)=>{
    const result=await ratingModel.findOne({
        where:{doctor_id:doctorId},
        attributes:[[fn('AVG',col('rating')),'avg']],
        raw:true,
        transaction
    })
    const avg=Number(result?.avg ?? 0)
    await doctormodel.update({averageRating:avg},{where:{id:doctorId},transaction})
}

export const addRatind=async(req,res)=>{
    const {id:patient_id}=req.loggedinuser
    const {doctor_id}=req.params
    const {rating,comment}=req.body

    const [status,message]=await withRatingTransaction(async(transaction)=>{
        const doctor=await lockDoctor(doctor_id,transaction)
        if(!doctor){
            return [400,'doctor not found']
        }

        const israting=await ratingModel.findAll({where:{patient_id,doctor_id},transaction})
        if(israting.length>0){
            return [400,'You have already rated this doctor']
        }

        const visits=await appointmentModel.findAll({
            where:{patient_id,doctor_id,appointmentStatus:[appointmentStatus.COMPLETED,appointmentStatus.CONFIRMED]},
            attributes:['id','appointmentStatus','dateTime'],
            transaction
        })
        
    const hasVisit = visits.some(
        (visit) =>
            visit.appointmentStatus === appointmentStatus.COMPLETED ||
            (visit.appointmentStatus === appointmentStatus.CONFIRMED && visit.dateTime < new Date())
    )
        if(!hasVisit){
            return [403,'you can only rate a doctor after a completed appointment']
        }

        await ratingModel.create({patient_id,doctor_id,rating,comment},{transaction})
        await refreshAverageRating(doctor_id,transaction)
        return [201,'Rating added successfully.']
    })
    return res.status(status).json({message})
}

export const getDoctorRating=async(req,res)=>{
    const {doctorid}=req.params
    const doctor=await doctormodel.findByPk(doctorid)
    if(!doctor){
        return res.status(404).json({message:"doctor not found"})
    }

const rating=await ratingModel.findAll({where:{doctor_id:doctorid},attributes:['id','rating','comment','createdAt']})
    if(rating.length===0){
        return res.status(200).json({message:"This doctor has no ratings yet",rating})
    }
    return res.status(200).json({ message: "Doctor ratings retrieved successfully",rating })
}


export const getAllRatings=async(req,res)=>{
    const rating=await ratingModel.findAll(
        {
            include:[
                {
                    model:patientModel,
                    as:'patientData',
                    attributes:['id','patientName']
                },
                {
                    model:doctormodel,
                    as:'doctorData',
                    attributes:['id','doctorName']
                }
            ],
            attributes:['id','rating','comment']
        }
    )
    return res.status(200).json({message:'rating is',rating})
}

export const deleteRating=async(req,res)=>{
    const {id,role}=req.loggedinuser
    const {ratingid}=req.params
    const rating=await ratingModel.findByPk(ratingid)
    if(!rating){
        return res.status(404).json({message:'can not find rating'})
    }
    const doctorid=rating.doctor_id
    const where={id:ratingid,doctor_id:doctorid}
    if(role==='patient'){
        if(rating.patient_id!==id){
            return res.status(403).json({message:'you can only delete your own rating'})
        }
        where.patient_id=id
    }

    const deleted=await withRatingTransaction(async(transaction)=>{
        if(!await lockDoctor(doctorid,transaction)) return false
        const count=await ratingModel.destroy({where,transaction})
        if(!count) return false

        await refreshAverageRating(doctorid,transaction)
        return true
    })
    if(!deleted){
        return res.status(404).json({message:'can not find rating'})
    }
    return res.status(200).json({message:'Rating deleted successfully.'})
}


export const getMyRatings=async(req,res)=>{
    const {id:patient_id}=req.loggedinuser
    const ratings=await ratingModel.findAll({
        where:{patient_id},
        attributes:['id','doctor_id','rating','comment']
    })
    return res.status(200).json({message:'your ratings',ratings})
}
