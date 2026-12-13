import appointmentModel from "../DB/models/appointment.model.js"
import doctormodel from "../DB/models/doctors.model.js"
import { Op } from "sequelize";
import { DateTime } from "luxon";

export const CheckBookingDates=()=>{
    return async (req,res,next)=>{
        const {dateTime,doctor_id,timezone}=req.body
        const doctor = await doctormodel.findByPk(doctor_id, { attributes: ['isActive'] })
        if (doctor && !doctor.isActive) {
            return res.status(409).json({ message: 'This doctor is no longer available for booking.' })
        }

        const appointmentTime = DateTime.fromFormat(dateTime, "dd-MM-yyyy hh:mm a", { zone: timezone });
        if (!appointmentTime.isValid) {
            return res.status(400).json({ message: "Invalid datetime format. Use dd-MM-yyyy hh-mm AM or PM" });
        }

        const appointmentCairo = appointmentTime.setZone("Africa/Cairo");


        if(appointmentCairo < DateTime.now().setZone("Africa/Cairo")){
            return res.status(400).json({ message: "Please book a future time" });
        }

        const existingBooking = await appointmentModel.findOne({
            where: {
                doctor_id,
                dateTime: {
                    [Op.gt]: new Date(appointmentTime.toJSDate().getTime() - 30 * 60000),
                    [Op.lt]: new Date(appointmentTime.toJSDate().getTime() + 30 * 60000)
                }
            }
        });

        if (existingBooking) {
            return res.status(400).json({ message: "The doctor already has an appointment within 30 minutes of this time" });
        }

        const startOfDay = appointmentCairo.startOf('day').toJSDate();
        const endOfDay = appointmentCairo.endOf('day').toJSDate();

        const maxBooking=await appointmentModel.findAndCountAll({where:{
            doctor_id,
            dateTime:{[Op.between]: [startOfDay, endOfDay]}
            }
        })
        if(maxBooking.count>=5){
            return res.status(400).json({ message: "Please select another day for your reservation to be completed on this day" });
        }
        next()
    }
}