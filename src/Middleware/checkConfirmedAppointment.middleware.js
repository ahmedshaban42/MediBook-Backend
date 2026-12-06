import { appointmentStatus } from "../constants/constants.js"
import appointmentModel from "../DB/models/appointment.model.js"


export const checkConfirmedAppointment=()=>{
    return async (req,res,next)=>{
        const {appointment_id}=req.params
        const appointment=await appointmentModel.findByPk(appointment_id)
        if(!appointment){
            return res.status(404).json({message:'appointment not found'})
        }
        if(appointment.appointmentStatus!==appointmentStatus.CONFIRMED){
            return res.status(400).json({ message: 'Appointment is not confirmed by admin' });
        }
        if(Number(appointment.doctor_id)!==Number(req.loggedinuser.id)){
            return res.status(403).json({ message: 'this appointment is not yours' });
        }
        next();
    }
}