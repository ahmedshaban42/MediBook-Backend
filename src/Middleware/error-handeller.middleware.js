export const errorHandler=(api)=>{
    return async(req,res,next)=>{
        try {
            await api(req,res,next)
        } catch (error) {
            return next(error)
        }
    }
}

const statusOf=(error)=>{
    const explicit=Number(error?.status || error?.statusCode)
    if(Number.isInteger(explicit) && explicit>=400 && explicit<600) return explicit
    const name=error?.name
    if(name==='SequelizeValidationError'||name==='SequelizeUniqueConstraintError'||name==='SequelizeConstraintError'||
        name==='SequelizeForeignKeyConstraintError') return 400
    return 500
}

const clientMessage=(error,status)=>{
    if(status>=500) return 'Something went wrong'
    if(status===400 && error?.type==='entity.parse.failed') return 'Invalid JSON body'
    if(String(error?.name||'').startsWith('Sequelize')) return 'Invalid data'
    switch(status){
        case 400: return 'Bad request'
        case 401: return 'Authentication required'
        case 403: return 'Forbidden'
        case 404: return 'Not found'
        case 409: return 'Request conflict'
        case 413: return 'Request body too large'
        case 415: return 'Unsupported media type'
        case 422: return 'Invalid data'
        case 429: return 'Too many requests'
        default: return 'Request could not be completed'
    }
}

export const globalhandelrMW=(error,req,res,next)=>{
    if(res.headersSent) return next(error)
    const status=statusOf(error)
    console.error('Request failed', { status, name: error?.name })
    return res.status(status).json({message:clientMessage(error,status)})
}