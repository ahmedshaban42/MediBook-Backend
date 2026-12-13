import doctormodel from '../../../../DB/models/doctors.model.js'
import { compareSync } from "bcrypt"
import {generateToken}from '../../../../utils/token.utils.js'
import {v4 as uuidv4}from 'uuid'
import { signOutSession } from "../../../../Services/signout.service.js"


export const signInDoctor=async(req,res)=>{
    const {email,password}=req.body
    const doctor=await doctormodel.findOne({where:{email,isVerified:true}})
    if(!doctor){
        return res.status(401).json({message:'email or password not valid'})
    }

    const ispassword=compareSync(password,doctor.password)
    if(!ispassword){
        return res.status(401).json({message:'email or password not valid'})
    }
    if (!doctor.isActive) {
        return res.status(403).json({ message: 'Doctor account is inactive. Contact the clinic administrator.' })
    }
    const accesstoken=generateToken({
        data:{id:doctor.id,role:doctor.role},
        sk:process.env.JWT_ACCESS_TOKEN_SECRETKEY_LOGIN,
        Options:{expiresIn:process.env.JWT_ACCESS_TOKEN_EXP_LOGIN,jwtid:uuidv4()}
    })

    const refreshtoken=generateToken({
        data:{id:doctor.id,role:doctor.role},
        sk:process.env.JWT_REFRESH_TOKEN_SECRETKEY_LOGIN,
        Options:{expiresIn:process.env.JWT_REFRESH_TOKEN_EXP_LOGIN,jwtid:uuidv4()}
    })
    return res.status(200).json({message:'Signed in successfully',accesstoken,refreshtoken})


}

export const signoutDoctor=async(req,res)=>{
    return signOutSession(req,res)
}