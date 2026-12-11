import doctormodel from '../../../DB/models/doctors.model.js'
import { compareSync, hashSync } from "bcrypt"
import { Sequelize } from 'sequelize'
import blacklistmodel from '../../../DB/models/blacklist.model.js'
import appointmentModel from '../../../DB/models/appointment.model.js'
import { DateTime } from 'luxon'
import { Op } from "sequelize";
import appointmentFileModel from '../../../DB/models/appointmentFile.models.js'
import patientModel from '../../../DB/models/patient.model.js'





export const getDoctorProfile=async(req,res)=>{
    const {id}=req.loggedinuser

    const doctor=await doctormodel.findByPk(id,{
        attributes:{exclude:['password','confirmotp','otpExpiresAt']}
    })
    if(!doctor){
        return res.status(404).json({message:'can not find doctor'})
    }

    res.status(200).json({message:'doctor:',doctor})
}

export const getAllDoctors=async(req,res)=>{
    const doctor=await doctormodel.findAll({
        attributes:['id','doctorName','specialization','experienceYears','averageRating','profileImage']
    })
    if(!doctor){
        return res.status(400).json({message:'can not find patient'})
    }
    res.status(200).json({message:'doctors:',doctor})
}

export const updatepassword=async(req,res)=>{
    const {id}=req.loggedinuser
    const {oldpassword,newpassword,confirmpassword}=req.body
    if(newpassword!==confirmpassword){
        return res.status(400).json({message:'new password and confirm password not match'})
    }

    const doctor=await doctormodel.findByPk(id)
    if(!doctor){
        return res.status(400).json({message:'can not find doctor'})
    }

    const ispasswordMatche=compareSync(oldpassword,doctor.password)
    if(!ispasswordMatche){
        return res.status(409).json({message:'invalid password'})
    }
    
    const hashpassword=hashSync(newpassword,+process.env.SALT)
    await doctormodel.update({password:hashpassword},{where:{id:doctor.id}})
    await doctor.save()

    await blacklistmodel.create(req.userToken)
    return res.status(200).json({message:'updateed password successfully '})


}


export const updateprofiledata=async(req,res)=>{
    const {id}=req.loggedinuser
    const {doctorName,phone,DOB,specialization,experienceYears}=req.body
    
    const doctor=await doctormodel.findByPk(id)
    if(!doctor){
        return res.status(404).json({message:'can not find patient'})
    }

    if(doctorName){
        doctor.doctorName=doctorName
    }
    if(phone){
        doctor.phone=phone
    }
    if(DOB){
        doctor.DOB=DOB
    }
    if(specialization){
        doctor.specialization=specialization
    }
    if(experienceYears!==undefined){
        doctor.experienceYears=experienceYears
    }
    await doctor.save()
    res.status(200).json({message:'profile updated successfully; if you changed your email, confirm it by the code we sent'})

}




export const completeAppointment=async(req,res)=>{
    const {id:doctorid}=req.loggedinuser
    const {appointmentId}=req.params
    const doctor=await doctormodel.findByPk(doctorid)

    if(!doctor){
        return res.status(404).json({message:'can not find doctor'})
    }

    const appointmentData=await appointmentModel.findOne({where:{id:appointmentId,doctor_id:doctorid,appointmentStatus:'confirmed'}})
    if(!appointmentData){
        return res.status(404).json({message:'can not find appointment'})
    }

    if(new Date(appointmentData.dateTime).getTime() > Date.now()){
        return res.status(409).json({message:'this appointment is in the future and cannot be completed yet'})
    }
    await appointmentModel.update({appointmentStatus:'completed'},{where:{id:appointmentData.id}})
    res.status(200).json({message:'done'})
}





export const getAllAppointmentInday=async(req,res)=>{
    const {id:doctorId}=req.loggedinuser
    const {dateTime}=req.query

    const appointmentDate = DateTime.fromFormat(dateTime, "yyyy-MM-dd",{zone:"Africa/Cairo"});

    if (!appointmentDate.isValid) {
        return res.status(400).json({ message: "Invalid date format. Use yyyy-MM-dd." });
    }

    const startOfDay = appointmentDate.startOf('day').toJSDate();
    const endOfDay = appointmentDate.endOf('day').toJSDate(); 

    const doctor=await doctormodel.findByPk(doctorId)
    if(!doctor){
        return res.status(404).json({message:'can not find patient'})
    }  
    
    const allAppointments = await appointmentModel.findAll({
            where: {
                doctor_id: doctorId,
                dateTime: {
                    [Op.between]: [startOfDay, endOfDay],
                },
            },
            include:[
                {
                    model:appointmentFileModel,
                    foreignKey:'appointmentId',
                    as:'appointmentFileData',
                    attributes:{exclude:['createdAt','updatedAt']},
                },
                {
                    model:patientModel,
                    as:'patientData',
                    attributes:['id','patientName']
                }
            ],
            order: [["dateTime", "ASC"]],
        });

    res.status(200).json({message:'Appointment is',allAppointments})
}