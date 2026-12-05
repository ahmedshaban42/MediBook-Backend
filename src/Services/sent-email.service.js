import { EventEmitter } from 'node:events'
import fs from 'node:fs'



export const sendemailservice = async ({ to, subject, html, attachments }) => {
  try {
    const body = {
      sender: { name: 'MediBook', email: process.env.USER_EMAIL },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    }
    if (Array.isArray(attachments) && attachments.length) {
      body.attachment = attachments.map((a) => ({
        name: a.filename,
        content: fs.readFileSync(a.path).toString('base64'),
      }))
    }
    const res = await fetch(process.env.BREVO_URL, {
      method: 'POST',
      headers: {
        'api-key': process.env.BREVO_API_KEY,
        'content-type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify(body),
    })
    if (!res.ok) {
      const text = await res.text()
      console.log('error in send email', res.status, text)
      return new Error('brevo ' + res.status + ': ' + text)
    }
  } catch (error) {
    console.log('error in send email', error)
    return error
  }
}

export const emitter = new EventEmitter()
emitter.on('sendEmail', (...args) => {
  const { to, subject, html, attachments } = args[0]
  sendemailservice({ to, subject, html, attachments })
})


// nodemailer to send email 
// import nodemailer from 'nodemailer'
// import { EventEmitter } from 'node:events'

// export const sendemailservice=async({to,subject,html,attachments})=>{
//     try{
//         const transporter=nodemailer.createTransport({
//             host:'smtp.gmail.com',
//             port:465,
//             secure:true,
//             auth:{
//                 user:process.env.USER_EMAIL,
//                 pass:process.env.USER_PASS,
//             }
//         })

//         const info=await transporter.sendMail({
//             from:`"no-replay" <${process.env.USER_EMAIL}>`,
//             to,
//             subject,
//             html,
//             attachments
//         })


//     }catch(error){
//         console.log('error in send email',error)
//         return error
//     }
// }

// export const emitter=new EventEmitter;
// emitter.on('sendEmail',(...args)=>{
//     const {to,subject,html,attachments}=args[0]
//     sendemailservice({
//         to,
//         subject,
//         html,
//         attachments
//     })

// })
/////////////////////////////////////////////////////