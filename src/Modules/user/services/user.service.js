import patientModel from "../../../DB/models/patient.model.js"
import { emitter } from "../../../Services/sent-email.service.js"
import { compareSync, hashSync } from "bcrypt"
import blacklistmodel from "../../../DB/models/blacklist.model.js"
import doctormodel from "../../../DB/models/doctors.model.js"
import appointmentModel from "../../../DB/models/appointment.model.js"
import { DateTime } from "luxon";
import {formatDateTimeIn , formatCairoDateTime}from '../../../utils/date-format.utils.js'
import {cloudinary}from '../../../config/cloudinary.config.js'
import MedicalHistoryModel from "../../../DB/models/MedicalHistory.model.js"
import {createZoomMeeting} from '../../../utils/zoom.js' 
import {AppointmentType,appointmentStatus}from '../../../constants/constants.js'
import fs from 'fs'
import { esc } from "../../../utils/escapeHtml.utils.js"
import { Op } from "sequelize"

export const getPatientProfile=async(req,res)=>{
    const {id}=req.loggedinuser

    const patient=await patientModel.findByPk(id,{
        attributes:{exclude:['password','confirmotp','otpExpiresAt']}
    })
    if(!patient){
        return res.status(404).json({message:'can not find patient'})
    }

    res.status(200).json({message:'patient:',patient})
}

export const updateprofiledata=async(req,res)=>{
    const {id}=req.loggedinuser
    const {patientName,newemail,currentPassword,phone,DOB,bloodtype}=req.body
    
    const patient=await patientModel.findByPk(id)
    if(!patient){
        return res.status(404).json({message:'can not find patient'})
    }

    if(patientName){
        patient.patientName=patientName
    }
    if(phone){
        patient.phone=phone
    }
    if(DOB){
        patient.DOB=DOB
    }
    if(bloodtype){
        patient.bloodtype=bloodtype
    }
    if(newemail){
        if(!compareSync(currentPassword,patient.password)){
            return res.status(409).json({message:'current password is not correct'})
        }

        const isemailexist=await patientModel.findOne({where:{email:newemail}})

        if(isemailexist){
            return res.status(400).json({message:'email is already exist'})
        }

        const otp=Math.floor(100000+Math.random()*900000).toString()
        const hashOtp=hashSync(otp,+process.env.SALT)
        const otpExpires = new Date(Date.now() + 10 * 60 * 1000);

        await patientModel.update({
            email:newemail,
            confirmotp:hashOtp,
            otpExpiresAt:otpExpires,
            isVerified:false},

            {where:{id:patient.id}
        })
        emitter.emit('sendEmail',{
            subject:'confirm your email',
            html:`<h1>${otp}</h1>`,
            to:newemail,
        })
    }
    await patient.save()
    res.status(200).json({message:'profile updated successfully; if you changed your email, confirm it by the code we sent'})
}

export const updatepassword=async(req,res)=>{
    const {id}=req.loggedinuser
    const {oldpassword,newpassword,confirmpassword}=req.body
    if(newpassword!==confirmpassword){
        return res.status(400).json({message:'new password and confirm password not match'})
    }
    const patient=await patientModel.findByPk(id)
    if(!patient){
        return res.status(400).json({message:'can not find patient'})
    }

    const ispasswordMatche=compareSync(oldpassword,patient.password)
    if(!ispasswordMatche){
        return res.status(409).json({message:'invalid password'})
    }
    
    const hashpassword=hashSync(newpassword,+process.env.SALT)
    await patientModel.update({password:hashpassword},{where:{id:patient.id}})
    await patient.save()

    await blacklistmodel.create(req.userToken)
    return res.status(200).json({message:'Password updated successfully'})


}


export const getAallDoctors=async(req,res)=>{

    const doctors=await doctormodel.findAll({
        where: { isActive: true },
        attributes: { exclude: ['password','isActive','isVerified','otpExpiresAt','confirmotp','role','updatedAt','createdAt','email','phone','DOB'] }
    })
    if (doctors.length === 0){
        return res.status(200).json({doctors})
    }
    res.status(200).json({ doctors });


}

export const AppointmentBooking=async(req,res)=>{
    const {id}=req.loggedinuser//patient id
    const {doctor_id ,dateTime,timezone,appointmenttype }=req.body

    const patient=await patientModel.findByPk(id)
    if(!patient){
        return res.status(400).json({message:'can not find patient'})
    }

    const doctor=await doctormodel.findByPk(doctor_id)
    if(!doctor){
        return res.status(400).json({message:'can not find doctor'})
    }
    if (!doctor.isActive) {
        return res.status(409).json({ message: 'This doctor is no longer available for booking.' })
    }

    const appointmentTime = DateTime.fromFormat(dateTime, "dd-MM-yyyy hh:mm a", { zone: timezone });
    if (!appointmentTime.isValid) {
        return res.status(400).json({ message: "invalid datetime use this format dd-MM-yyyy hh-mm AM or PM" });
    }

    if (appointmentTime < DateTime.now()) {
        return res.status(400).json({ message: "Please choose a future date and time" });
    }

    const hour = appointmentTime.setZone("Africa/Cairo").hour;
    if (hour < 8 || hour >= 20) {
        return res.status(400).json({ message: "Bookings can be made from 8 am to 8 pm" });
    }
    const minute = appointmentTime.setZone("Africa/Cairo").minute;
    if (minute !== 0 && minute !== 30) {
        return res.status(400).json({ message: "appointments start every 30 minutes, please pick :00 or :30" });
    }
    if (appointmentTime > DateTime.now().plus({ days: 90 })) {
        return res.status(400).json({ message: "bookings can be made up to 90 days ahead" });
    }

    const cairoTime = appointmentTime.setZone("Africa/Cairo").toISO();


    const formattedLocalTime = formatDateTimeIn(appointmentTime.toJSDate(), timezone);
    const formattedCairoTime = formatCairoDateTime(appointmentTime.toJSDate());
    const cairoSlot = appointmentTime.setZone("Africa/Cairo");

    const sameDayBooking = await appointmentModel.findOne({
        where: {
            patient_id: id,
            doctor_id: doctor.id,
            dateTime: {
                [Op.between]: [cairoSlot.startOf('day').toJSDate(), cairoSlot.endOf('day').toJSDate()]
            }
        }
    })
    if (sameDayBooking) {
        return res.status(400).json({
            message: `you already have an appointment with Dr. ${doctor.doctorName} at ${formatCairoDateTime(sameDayBooking.dateTime)} (Cairo time)`
        })
    }
    const clashSlot = await appointmentModel.findOne({
        where: {
            patient_id: id,
            doctor_id: { [Op.ne]: doctor.id },
            dateTime: {
                [Op.gt]: new Date(appointmentTime.toJSDate().getTime() - 30 * 60000),
                [Op.lt]: new Date(appointmentTime.toJSDate().getTime() + 30 * 60000)
            }
        },
        include: [
            { model: doctormodel, as: 'doctorData', attributes: ['id', 'doctorName'] }
        ]
    })
    if (clashSlot) {
        const clashDoctorName = clashSlot.doctorData && clashSlot.doctorData.doctorName
        return res.status(400).json({
            message: `you already have an appointment with ${clashDoctorName ? 'Dr. ' + clashDoctorName : 'another doctor'} at ${formatCairoDateTime(clashSlot.dateTime)} (Cairo time)`
        })
    }
    let zoomData=null
    if(appointmenttype===AppointmentType.VIDEO){
        try{
            zoomData=await createZoomMeeting({
                topic:`Appointment with Dr. ${doctor.doctorName}`,
                start_time:appointmentTime.setZone('UTC').toISO(),
                duration:30
            })
        }catch(error){
            console.error("Zoom error:",  error.response?.data || error.message || error);
            return res.status(500).json({ message: "Failed to create Zoom meeting" });
        }
    }
    
    let newAppointment
    try{
        newAppointment=await appointmentModel.create({
            doctor_id :doctor.id,
            dateTime:cairoTime,
            patient_id :id,
            zoomLink:zoomData?.join_url,
            appointmenttype: appointmenttype || AppointmentType.IN_PERSON
        })
    }catch(error){
        if(error.name === 'SequelizeUniqueConstraintError'){
            return res.status(409).json({message:'this slot was just taken, please pick another time'})
        }
        throw error
    }
    emitter.emit('sendEmail', {
        subject: 'Your Booking Details',
        html: `
        <h1>Appointment Confirmation</h1>
        <p><strong>Appointment ID:</strong> ${newAppointment.id}</p>
        <p><strong>Status:</strong> ${newAppointment.appointmentStatus}</p>
        <p><strong>Date & Time:</strong> ${formattedCairoTime} (Cairo Time)</p>
        <p><strong>Patient:</strong> ${esc(patient.patientName)}</p>
        <p><strong>Doctor:</strong> ${esc(doctor.doctorName)}</p>
        <p><strong>Doctor's Specialty:</strong> ${esc(doctor.specialization)}</p>
        ${zoomData ? `<p><strong>Zoom Meeting:</strong> <a href="${zoomData.join_url}">${zoomData.join_url}</a></p>` : ''}
        <p><i>Please keep this email for your records. If you have any questions, feel free to contact us.</i></p>
        `,
        to: patient.email,
    });

    return res.status(201).json({ 
        message:"done",
        localTime: formattedLocalTime + ` (${timezone})`,
        cairoTime: formattedCairoTime + ` (cairo time) `,
        zoomLink:zoomData?.join_url
    });
    
}


export const ModifyBookingDate=async(req,res)=>{
    const {id}=req.loggedinuser
    const {appointmentid,newDateTime,timezone}=req.body

    const patient=await patientModel.findByPk(id)
    if(!patient){
        return res.status(400).json({message:'can not find patient'})
    }

    const appointment = await appointmentModel.findOne({
        where: { id: appointmentid, patient_id: id },
    });
    if (!appointment) {
        return res.status(404).json({ message: 'Appointment not found' });
    }

    const doctor=await doctormodel.findByPk(appointment.doctor_id)
    if(!doctor){
        return res.status(400).json({message:'can not find doctor'})
    }
    if (!doctor.isActive) {
        return res.status(409).json({ message: 'This doctor is no longer available for booking.' })
    }

    const appointmentTime = DateTime.fromFormat(newDateTime, "dd-MM-yyyy hh:mm a", { zone: timezone });
    if (!appointmentTime.isValid) {
        return res.status(400).json({ message: "invalid newDateTime use this format dd-MM-yyyy hh-mm AM or PM" });
    }

    if (appointmentTime < DateTime.now()) {
        return res.status(400).json({ message: `please choose a future date `});
    }
    if (appointmentTime > DateTime.now().plus({ days: 90 })) {
        return res.status(400).json({ message: "bookings can be made up to 90 days ahead" });
    }

    const hour = appointmentTime.setZone("Africa/Cairo").hour;
    if (hour < 8 || hour >= 20) {
        return res.status(400).json({ message: "Bookings can be made from 8 am to 8 pm" });
    }
    const minute = appointmentTime.setZone("Africa/Cairo").minute;
    if (minute !== 0 && minute !== 30) {
        return res.status(400).json({ message: "appointments start every 30 minutes, please pick :00 or :30" });
    }

    const cairoTime = appointmentTime.setZone("Africa/Cairo").toISO();

    const formattedLocalTime = formatDateTimeIn(appointmentTime.toJSDate(), timezone);
    const formattedCairoTime = formatCairoDateTime(appointmentTime.toJSDate());

    const cairoSlot = appointmentTime.setZone("Africa/Cairo")
    const sameDayBooking=await appointmentModel.findOne({
        where:{
            id:{[Op.ne]:appointmentid},
            patient_id:id,
            doctor_id:doctor.id,
            dateTime: {
                [Op.between]: [cairoSlot.startOf('day').toJSDate(), cairoSlot.endOf('day').toJSDate()]
            }
        }
    })
    if(sameDayBooking){
        return res.status(400).json({
            message: `you already have an appointment with Dr. ${doctor.doctorName} at ${formatCairoDateTime(sameDayBooking.dateTime)} (Cairo time)`
        })
    }
    const clashSlot=await appointmentModel.findOne({
        where:{
            id: { [Op.ne]: appointment.id },
            patient_id: id,
            doctor_id: { [Op.ne]: doctor.id },
            dateTime: {
                [Op.gt]: new Date(appointmentTime.toJSDate().getTime() - 30 * 60000),
                [Op.lt]: new Date(appointmentTime.toJSDate().getTime() + 30 * 60000)
            }
        },
        include: [
            { model: doctormodel, as: 'doctorData', attributes: ['id', 'doctorName'] }
        ]
    })
    if (clashSlot) {
        const clashDoctorName = clashSlot.doctorData && clashSlot.doctorData.doctorName
        return res.status(400).json({
            message: `you already have an appointment with ${clashDoctorName ? 'Dr. ' + clashDoctorName : 'another doctor'} at ${formatCairoDateTime(clashSlot.dateTime)} (Cairo time)`
        })
    }
    const from = new Date(appointmentTime.toJSDate().getTime() - 30 * 60000)
    const to = new Date(appointmentTime.toJSDate().getTime() + 30 * 60000)
    const doctorBusy = await appointmentModel.findOne({ where: {
        id: { [Op.ne]: appointment.id },
        doctor_id: doctor.id,
        dateTime: { [Op.gt]:from,[Op.lt]:to }
    }})
    if (doctorBusy) {
    return res.status(400).json({
    message: 'the doctor already has an appointment within 30 minutes of this time'
    })
    }

    try{
        await appointmentModel.update({dateTime:cairoTime},{where:{id:appointment.id}})
    }catch(error){
        if(error.name==='SequelizeUniqueConstraintError'){
            return res.status(409).json({message:'this slot was just taken, please pick another time'})
        }
        throw error
    }

    emitter.emit('sendEmail', {
        subject: 'Your Booking Details',
        html: `
        <h1>Appointment Confirmation after update</h1>
        <p><strong>Appointment ID:</strong> ${appointment.id}</p>
        <p><strong>Status:</strong> ${appointment.appointmentStatus}</p>
        <p><strong>Date & Time:</strong> ${formattedCairoTime} (Cairo Time)</p>
        <p><strong>Patient:</strong> ${esc(patient.patientName)}</p>
        <p><strong>Doctor:</strong> ${esc(doctor.doctorName)}</p>
        <p><strong>Doctor's Specialty:</strong> ${esc(doctor.specialization)}</p>
        <p><i>Please keep this email for your records. If you have any questions, feel free to contact us.</i></p>
        `,
        to: patient.email,
    });
    res.status(200).json({ 
        message:"done",
        localTime: formattedLocalTime + ` (${timezone})`,
        cairoTime: formattedCairoTime + ` (cairo time) `
    });
}
export const Cancellation = async (req, res) => {
    try {
    const { id } = req.loggedinuser;
    const { appointmentid } = req.body;

    if (!appointmentid) {
        return res.status(400).json({ message: 'appointmentid is required' });
    }

    const patient = await patientModel.findByPk(id);
    if (!patient) {
        return res.status(404).json({ message: 'Patient not found' });
    }

    
    const appointment = await appointmentModel.findOne({
        where: { id: appointmentid, patient_id: id },
    });
    if (!appointment) {
        return res.status(404).json({ message: 'Appointment not found' });
    }

    if (appointment.appointmentStatus === appointmentStatus.COMPLETED) {
        return res.status(409).json({ message: 'a completed appointment cannot be cancelled' });
    }

    const prescription = await MedicalHistoryModel.findOne({ where: { appointment_id: appointment.id } });
    if (prescription) {
        return res.status(409).json({ message: 'this appointment has a prescription and cannot be cancelled' });
    }

    await appointment.destroy();

    const cancelledDoctor = await doctormodel.findByPk(appointment.doctor_id);

    emitter.emit('sendEmail', {
        subject: 'Your booking has been cancelled',
        html: `
            <h1>Your appointment has been cancelled</h1>
            <p><strong>Appointment ID:</strong> ${appointment.id}</p>
            <p><strong>Date & Time:</strong> ${formatCairoDateTime(appointment.dateTime)} (Cairo Time)</p>
            <p><strong>Doctor:</strong> ${esc(cancelledDoctor?.doctorName)}</p>
            <p><strong>Doctor's Specialty:</strong> ${esc(cancelledDoctor?.specialization)}</p>
            <p><i>If this was a mistake, you can book a new appointment from the website.</i></p>
        `,
        to: patient.email,
    });

    return res.status(200).json({ message: 'Appointment cancelled successfully' });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};
export const getAllAppointments=async(req,res)=>{
    const {id}=req.loggedinuser
    const patient=await patientModel.findByPk(id)
    if(!patient){
        return res.status(400).json({message:"Patient not found."})
    }

    const data=await appointmentModel.findAll({
        where:{
            patient_id:patient.id,
        },
        include:[
            {
                model:patientModel,
                as:'patientData',
                attributes:['patientName']
            },
            {
                model:MedicalHistoryModel,
                as:'MedicalHistoryAppointmentData',
                include:[
                    {
                        model:doctormodel,
                        as:'doctorData',
                        attributes:['id','doctorName','specialization','experienceYears']
                    }
                ],
                attributes:['id','notes','diagnosis','medications','requestedTests']
            }
        ],
        attributes:{exclude:['createdAt','updatedAt']}
    })
    res.status(200).json({message:"Appointments fetched successfully",data})
}


export const uploadProfilePictureCloud=async(req,res)=>{
    const {id:patientid}=req.loggedinuser
    const {file}=req
    if(!file){
        return res.status(400).json({message:'no file uploaded'})
    }
    const patient=await patientModel.findByPk(patientid)
    if(!patient){
        return res.status(404).json({message:'patient not found'})
    }
    const {secure_url,public_id}=await cloudinary().uploader.upload(file.path,{
        folder:`${process.env.CLOUDINARY_FOLDER}/patient/ProfilePicture`
    })
    await fs.promises.unlink(file.path).catch(()=>{})
    await patient.update({
        profileImageUrl:secure_url,
        profileImagePublicId:public_id
    })

    res.status(200).json({ message: 'Patient image updated successfully', patient:{profileImageUrl:secure_url,coverImageUrl:patient.coverImageUrl} });
}


export const uploadCoverPictureCloud=async(req,res)=>{
    const {id:patientid}=req.loggedinuser
    const {file}=req
    if(!file){
        return res.status(400).json({message:'no file uploaded'})
    }
    const patient=await patientModel.findByPk(patientid)
    if(!patient){
        return res.status(404).json({message:'patient not found'})
    }
    const {secure_url,public_id}=await cloudinary().uploader.upload(file.path,{
        folder:`${process.env.CLOUDINARY_FOLDER}/patient/coverPicture`
    })
    await fs.promises.unlink(file.path).catch(()=>{})
    
    await patient.update({
        coverImageUrl:secure_url,
        coverImagePublicId:public_id
    })

    res.status(200).json({ message: 'Patient image updated successfully', patient:{profileImageUrl:patient.profileImageUrl,coverImageUrl:secure_url} });
}

export const deleteProfilePictureCloud=async(req,res)=>{
    const {id:patientid}=req.loggedinuser
    const patient=await patientModel.findByPk(patientid)
    if(!patient){
        return res.status(404).json({message:'patient not found'})
    }

    if(patient.profileImageUrl===null||patient.profileImagePublicId===null){
        return res.status(400).json({message:'no profile picture to delete'})
    }
    const ProfilePictureid=patient.profileImagePublicId
    const data=await cloudinary().uploader.destroy(ProfilePictureid)
    if (data.result !== "ok") {
        return res.status(500).json({ message: "Failed to delete profile picture from Cloudinary", error: data });
    }

    const updatePathient=await patient.update({
        profileImageUrl:null,
        profileImagePublicId:null},
        {where:{id:patientid}}
    )
    res.json({ message: 'Patient image delete successfully' });
}


export const deleteCoverPictureCloud=async(req,res)=>{
    const {id:patientid}=req.loggedinuser
    const patient=await patientModel.findByPk(patientid)
    if(!patient){
        return res.status(404).json({message:'patient not found'})
    }

    if(patient.coverImageUrl===null||patient.coverImagePublicId===null){
        return res.status(400).json({message:'no profile picture to delete'})
    }
    const coverImagePublicId=patient.coverImagePublicId
    const data=await cloudinary().uploader.destroy(coverImagePublicId)
    if (data.result !== "ok") {
        return res.status(500).json({ message: "Failed to delete cover picture from Cloudinary", error: data });
    }

    const updatePathient=await patient.update({
        coverImageUrl:null,
        coverImagePublicId:null},
        {where:{id:patientid}}
    )
    res.json({ message: 'Patient image delete successfully' });
}