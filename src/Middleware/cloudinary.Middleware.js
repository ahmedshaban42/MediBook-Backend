import multer from 'multer'
import fs from 'fs'




import multer from 'multer'

const mapMulterError = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(413).json({ message: 'File too large. Max 5MB per file.' })
        }
        if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
            return res.status(400).json({ message: 'Too many files. Max 5 files per upload.' })
        }
        return res.status(400).json({ message: 'Upload failed. Check the file and try again.' })
    }
    if (err && err.code === 'INVALID_FILE_TYPE') {
        return res.status(400).json({ message: 'Invalid file type. Only JPEG images are allowed.' })
    }
    return next(err)
}

export const MulterCloud=(allowExtentionns=[])=>{
    const storage=multer.diskStorage({})

    const fileFilter=(req,file,cb)=>{
        if(allowExtentionns.includes(file.mimetype)){
            cb(null,true)
        }else{
            const error=new Error('invalid file type')
            error.code='INVALID_FILE_TYPE'
            cb(error)
        }
    }

    const upload=multer({fileFilter,storage,limits:{fileSize:5*1024*1024 , files:5 , fields:10}})

    return {
        single:(field)=>[upload.single(field), mapMulterError],
        array:(field,max)=>[upload.array(field,max), mapMulterError],
    }
}