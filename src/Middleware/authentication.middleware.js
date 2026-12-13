import jwt from 'jsonwebtoken'
import blacklistmodel from '../DB/models/blacklist.model.js'
import adminModel from '../DB/models/admin.model.js';
import doctormodel from '../DB/models/doctors.model.js';
import patientModel from '../DB/models/patient.model.js';



export const authenticationMiddleware=()=>{
    return async(req,res,next)=>{
        const authHeader = req.headers.authorization;
        const accesstoken = authHeader && authHeader.split(' ')[1];

        if(!accesstoken){
            return res.status(401).json({message:'please enter access token'})
        }

        let decodeddata
        try{
            decodeddata=jwt.verify(accesstoken,process.env.JWT_ACCESS_TOKEN_SECRETKEY_LOGIN)
        }catch(err){
            return res.status(401).json({message:'session expired, please login again'})
        }

        const isblacklistedtoken=await blacklistmodel.findOne({where:{tokenid:decodeddata.jti}})
        if(isblacklistedtoken){
            return res.status(401).json({message:'please login first'})
        }

        let user;
        if (decodeddata.role === "admin") {
            user = await adminModel.findByPk(decodeddata.id);
        } else if (decodeddata.role === "doctor") {
            user = await doctormodel.findByPk(decodeddata.id);
        } else if (decodeddata.role === "patient") {
            user = await patientModel.findByPk(decodeddata.id);
        } else {
            return res.status(401).json({ message: "invalid role in token" });
        }

        if(!user){
            return res.status(401).json({message:'account not found, please login again'})
        }

        if (decodeddata.role === 'doctor' && !user.isActive) {
            return res.status(403).json({ message: 'Doctor account is inactive. Contact the clinic administrator.' })
        }

        req.loggedinuser=user
        req.userToken={tokenid:decodeddata.jti,expirydata:decodeddata.exp}
        next()
    }
}









export const authorizationMiddleware=(allowroles)=>{
    return async(req,res,next)=>{
        const {role}=req.loggedinuser
        const isrloeallowed=allowroles.includes(role)
        if(!isrloeallowed){
            return res.status(403).json({message:'unauthorized'})
        }
        next()
        
    }
}
