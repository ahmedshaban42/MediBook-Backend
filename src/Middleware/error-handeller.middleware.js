export const errorHandler=(api)=>{
    return async(req,res,next)=>{
        api(req,res,next).catch((error)=>{
            console.log(`Error in ${req.url} from error handeler middleWare`,error)
            return next(error)
        })
    }
}

const statusOf=(error)=>{
    const explicit=Number(error.status||error.statusCode)
    if(explicit>=400&&explicit<600) return explicit
    const name=String(error.name||'')
    if(name==='SequelizeValidationError'||name==='SequelizeUniqueConstraintError'||name==='SequelizeConstraintError'||name==='SequelizeForeignKeyConstraintError') return 400
    return 500
}

const clientMessage=(error,status)=>{
    if(status>=500) return 'somthing went wrong'
    if(String(error.name||'').startsWith('Sequelize')) return 'invalid data'
    return error.message||'request could not be completed'
}

export const globalhandelrMW= (error,req,res,next)=>{
    const status=statusOf(error)
    console.log(`global error handelr ${status}: ${error.message}`)
    return res.status(status).json({message:clientMessage(error,status)})
}