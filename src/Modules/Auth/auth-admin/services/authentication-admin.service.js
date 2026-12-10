import blacklistmodel from "../../../../DB/models/blacklist.model.js";
import adminModel from "../../../../DB/models/admin.model.js";
import { generateToken,verifyToken } from "../../../../utils/token.utils.js";
import {v4 as uuidv4}from 'uuid'
import { compareSync } from "bcrypt";
import { signOutSession } from "../../../../Services/sign-out.service.js"


export const signInadmin=async(req,res)=>{
    const{email,password}=req.body
    const admin=await adminModel.findOne({where:{email}})
    if(!admin){
        return res.status(400).json({message:'email or password not valid'})
    }
    if(!compareSync(password,admin.password)){
        return res.status(400).json({message:'email or password not valid'})
    }

    const accesstoken=generateToken({
        data:{
            id:admin.id,
            role:admin.role
        },
        sk:process.env.JWT_ACCESS_TOKEN_SECRETKEY_LOGIN,
        Options:{expiresIn:process.env.JWT_ACCESS_TOKEN_EXP_LOGIN,jwtid:uuidv4()}
    })

    const refreshtoken=generateToken({
        data:{
            id:admin.id,
            role:admin.role
        },
        sk:process.env.JWT_REFRESH_TOKEN_SECRETKEY_LOGIN,
        Options:{expiresIn:process.env.JWT_REFRESH_TOKEN_EXP_LOGIN,jwtid:uuidv4()}
    })
    res.status(200).json({message:'login susseccfully',accesstoken,refreshtoken})


}


export const signoutadmin=async(req,res)=>{
    return signOutSession(req,res)
}