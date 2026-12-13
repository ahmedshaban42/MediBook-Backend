import appointmentModel from "../../../DB/models/appointment.model.js";
import doctormodel from "../../../DB/models/doctors.model.js";
import MedicalHistoryModel from "../../../DB/models/MedicalHistory.model.js";
import patientModel from "../../../DB/models/patient.model.js";
import adminModel from "../../../DB/models/admin.model.js";
import { emitter } from "../../../Services/sent-email.service.js";
import { generatePrescriptionHTML } from "../../../utils/htmlForSentprescription.utils.js";
import { generatePDF } from "../../../utils/puppeteer.utiles.js";








export const createMedicalHistory =async(req,res)=>{
    const {id:doctor_id}=req.loggedinuser
    const {appointment_id}=req.params
    const {notes,diagnosis,medications,requestedTests}=req.body

    const appointment=await appointmentModel.findByPk(appointment_id)
    if(!appointment){
        return res.status(404).json({message:'appointment not found'})
    }
    const patient_id=appointment.patient_id
    const patient=await patientModel.findByPk(patient_id)
    if(!patient){
        return res.status(404).json({message:'patient not found'})
    }

    const doctor=await doctormodel.findByPk(doctor_id)
    if(!doctor){
        return res.status(404).json({message:'doctor not found'})
    }
    const foundMHforAppointmentModel=await MedicalHistoryModel.findOne({where:{appointment_id}})
    if(foundMHforAppointmentModel){
        return res.status(400).json({message:'this appointment already has Medical History'})
    }

    const newMedicalHistory=new MedicalHistoryModel({
        doctor_id,
        patient_id,
        appointment_id,
        notes,
        diagnosis,
        medications,
        requestedTests
    })
    
    const data={
        appointmentID:appointment.id,
        visitDate:appointment.dateTime,
        issuedAt:new Date(),
        patientName:patient.patientName,
        doctorName:doctor.doctorName,
        doctorspecialization:doctor.specialization,
        diagnosis,
        notes,
        medications,
        requestedTests
    }
    const html=generatePrescriptionHTML(data)

    const fileName = `prescription-${appointment.id}.pdf`;
    const pdf = await generatePDF(html);

    await newMedicalHistory.save()
    emitter.emit("sendEmail",{
        subject: 'Your prescription Details',
        to:patient.email,
        html,
        attachments:[
            {
                filename: fileName,
                content: pdf
            }
        ]

    })
    res.status(201).json({message:'Medical history saved',data:newMedicalHistory})
}


export const getMedicalHistoryforDoctorUsingId=async(req,res)=>{
    const {id:doctor_id}=req.loggedinuser
    const {MedicalHistory_id}=req.params

    const MH=await MedicalHistoryModel.findOne(
        {
            where:{
                id:MedicalHistory_id,doctor_id
            },
            include:[
                { 
                    model: patientModel  ,
                    as : 'patientData',
                    attributes:['id','patientName','phone','gender','bloodtype','DOB'] 
                },
                { 
                    model: appointmentModel,
                    as: 'appointmentData',
                    attributes:['id','dateTime']
                }
            ],
            attributes:['id','notes','diagnosis','medications','requestedTests']
        }

    )
    if(!MH){
        return res.status(404).json({message:'MedicalHistory not found'})
    }
    res.status(200).json({message:'Medical history data',data:MH})
} 

export const getAllMedicalHistoryforDoctor=async(req,res)=>{
    const {id:doctor_id}=req.loggedinuser
    const MH=await MedicalHistoryModel.findAll(
        {
            where:{
                doctor_id
            },
            include:[
                { 
                    model: patientModel  ,
                    as : 'patientData',
                    attributes:['id','patientName','phone','gender','bloodtype','DOB'] 
                },
                { 
                    model: appointmentModel,
                    as: 'appointmentData',
                    attributes:['id','dateTime']
                }
            ],
            attributes:['id','notes','diagnosis','medications','requestedTests','createdAt']
        }
    )
    if(!MH){
        return res.status(404).json({message:'MedicalHistory not found'})
    }
    res.status(200).json({message:'Medical history data',data:MH})
}

export const getMedicalHistoryforPatientUsingId=async(req,res)=>{
    const {id:patient_id}=req.loggedinuser
    const {MedicalHistory_id}=req.params

    const MH=await MedicalHistoryModel.findOne({
        where:{
            id:MedicalHistory_id,
            patient_id
        },
        include:[
            {
                model:patientModel,
                as:'patientData',
                attributes:['id','patientName','phone','gender','bloodtype','DOB'] 
            },
            {
                model:doctormodel,
                as:'doctorData',
                attributes:['id','doctorName','specialization',] 
            },
            {
                model:appointmentModel,
                as:"appointmentData",
                attributes:['id','dateTime']
            }
        ],
        attributes:['id','notes','diagnosis','medications','requestedTests']
    })
    if(!MH){
        return res.status(404).json({message:'MedicalHistory not found'})
    }
    res.status(200).json({message:'Medical history data',data:MH})
}

export const getAllMedicalHistoryforPatient=async(req,res)=>{
    const {id:patient_id}=req.loggedinuser

    const MH=await MedicalHistoryModel.findAll({
        where:{
            patient_id
        },
        include:[
            {
                model:patientModel,
                as:'patientData',
                attributes:['id','patientName','phone','gender','bloodtype','DOB'] 
            },
            {
                model:doctormodel,
                as:'doctorData',
                attributes:['id','doctorName','specialization'] 
            },
            {
                model:appointmentModel,
                as:"appointmentData",
                attributes:['id','dateTime']
            }
        ],
        attributes:['id','notes','diagnosis','medications','requestedTests']
    })
    if(!MH){
        return res.status(404).json({message:'MedicalHistory not found'})
    }
    res.status(200).json({message:'Medical history data',data:MH})
}


export const getMedicalHistoryForAdmin =async(req,res)=>{
    const {MedicalHistory_id,doctor_id,patient_id}=req.query
    const filter={}
    if(MedicalHistory_id)filter.id=MedicalHistory_id
    if(doctor_id)filter.doctor_id=doctor_id
    if(patient_id)filter.patient_id=patient_id

    const MH=await MedicalHistoryModel.findAll(
        {
            where:filter,
            include:[
                {
                    model:patientModel,
                    as:'patientData',
                    attributes:['id','patientName','phone','gender','bloodtype','DOB'] 
                },
                {
                    model:doctormodel,
                    as:'doctorData',
                    attributes:['id','doctorName','email','phone','specialization','DOB','gender'] 
                },
                {
                    model:appointmentModel,
                    as:"appointmentData",
                    attributes:['id','dateTime']
                }
            ],
            attributes:['id','notes','diagnosis','medications','requestedTests']
        },
)

    if(!MH || MH.length===0){
        return res.status(200).json({message:'Medical History data',data:[]})
    }
    res.status(200).json({message:'Medical history data',data:MH})
}


export const updateMedicalHistory=async(req,res)=>{
    const {id:doctorid}=req.loggedinuser
    const {MedicalHistoryid}=req.params
    const {notes,diagnosis,medications,requestedTests}=req.body
    const MH=await MedicalHistoryModel.findOne({where:{id:MedicalHistoryid,doctor_id:doctorid}})
    if(!MH){
        return res.status(404).json({message:'medical history not found'})
    }

    if(notes){
        MH.notes=notes
    }
    if(diagnosis){
        MH.diagnosis=diagnosis
    }
    if(medications){
        MH.medications=medications
    }
    if(requestedTests){
        MH.requestedTests=requestedTests
    }
    await MH.save()
    return res.status(200).json({ message: 'Medical history updated successfully', data: MH })
}


export const deleteMedicalHistory=async(req,res)=>{
    const {id:adminId}=req.loggedinuser
    const {MedicalHistory_id}=req.params

    const admin=await adminModel.findByPk(adminId)
    if(!admin){
        return res.status(400).json({message:'can not find admin'})
    }

    const MH=await MedicalHistoryModel.findByPk(MedicalHistory_id)
    if(!MH){
        return res.status(404).json({message:'medical history not found'})
    }

    MH.deletedBy=admin.id
    await MH.save()
    await MH.destroy()

    console.info('Medical history deleted',{
        adminId:admin.id,
        MedicalHistory_id:MH.id,
        patient_id:MH.patient_id,
        doctor_id:MH.doctor_id,
        appointment_id:MH.appointment_id
    })

    return res.status(200).json({message:'medical history deleted',id:MH.id})
}



export const downloadPrescription=async(req,res)=>{
    const {id:patient_id}=req.loggedinuser
    const {MedicalHistory_id}=req.params

    const MH=await MedicalHistoryModel.findOne({where:{id:MedicalHistory_id,patient_id}})
    if(!MH){
        return res.status(404).json({message:'medical history not found'})
    }
    const patient=await patientModel.findByPk(patient_id)
    const doctor=await doctormodel.findByPk(MH.doctor_id)
    const appointment=await appointmentModel.findByPk(MH.appointment_id)
    if(!patient||!doctor||!appointment){
        return res.status(404).json({message:'can not build the prescription'})
    }

    const data={
        appointmentID:MH.appointment_id,
        visitDate:appointment.dateTime,
        issuedAt:MH.createdAt,
        patientName:patient.patientName,
        doctorName:doctor.doctorName,
        doctorspecialization:doctor.specialization,
        diagnosis:MH.diagnosis,
        notes:MH.notes,
        medications:MH.medications,
        requestedTests:MH.requestedTests
    }
    const html=generatePrescriptionHTML(data)
    const fileName=`prescription-${MH.appointment_id}.pdf`
    const pdf=await generatePDF(html)
    return res.attachment(fileName).send(pdf)
}