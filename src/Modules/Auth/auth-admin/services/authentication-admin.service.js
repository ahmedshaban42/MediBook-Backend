import adminModel from "../../../../DB/models/admin.model.js";
import { generateToken } from "../../../../utils/token.utils.js";
import {v4 as uuidv4}from 'uuid'
import { compareSync } from "bcrypt";
import { signOutSession } from "../../../../Services/signout.service.js"


export const signInadmin=async(req,res)=>{
    const{email,password}=req.body
    const admin=await adminModel.findOne({where:{email}})
    if(!admin){
        return res.status(401).json({message:'email or password not valid'})
    }
    if(!compareSync(password,admin.password)){
        return res.status(401).json({message:'email or password not valid'})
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
    return res.status(200).json({message:'Signed in successfully',accesstoken,refreshtoken})


}


export const signoutadmin=async(req,res)=>{
    return signOutSession(req,res)
}