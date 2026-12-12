import { EventEmitter } from 'node:events'
import fs from 'node:fs'
import path from 'node:path'
import { google } from 'googleapis'

const SENDER = process.env.GMAIL_SENDER

const oauth2Client = new google.auth.OAuth2(
  process.env.GMAIL_CLIENT_ID,
  process.env.GMAIL_CLIENT_SECRET,
  'https://developers.google.com/oauthplayground'
)
oauth2Client.setCredentials({ refresh_token: process.env.GMAIL_REFRESH_TOKEN })

const gmail = google.gmail({ version: 'v1', auth: oauth2Client })

const b64 = (buf) => Buffer.from(buf).toString('base64').replace(/(.{76})/g, '$1\r\n')
const b64url = (str) => Buffer.from(str, 'utf8').toString('base64')
  .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

const buildRawMessage = ({ to, subject, html, attachments = [] }) => {
  const boundary = `mb_${Date.now()}_${Math.random().toString(36).slice(2)}`
  const headers = [
    `From: "MediBook" <${SENDER}>`,
    `To: ${to}`,
    `Date: ${new Date().toUTCString()}`,
    `Subject: =?UTF-8?B?${Buffer.from(subject || '', 'utf8').toString('base64')}?=`,
    'MIME-Version: 1.0',
  ]
  const body = []

  if (attachments.length) {
    headers.push(`Content-Type: multipart/mixed; boundary="${boundary}"`)
    body.push(`--${boundary}`, 'Content-Type: text/html; charset="UTF-8"',
      'Content-Transfer-Encoding: base64', '', b64(html || ''))
    for (const a of attachments) {
      const name = a.filename || path.basename(a.path)
      const content = a.content ? Buffer.from(a.content) : fs.readFileSync(a.path)
      body.push(`--${boundary}`,
        `Content-Type: ${a.contentType || 'application/pdf'}; name="${name}"`,
        'Content-Transfer-Encoding: base64',
        `Content-Disposition: attachment; filename="${name}"`, '', b64(content))
    }
    body.push(`--${boundary}--`)
  } else {
    headers.push('Content-Type: text/html; charset="UTF-8"', 'Content-Transfer-Encoding: base64')
    body.push(b64(html || ''))
  }

  return b64url(headers.join('\r\n') + '\r\n\r\n' + body.join('\r\n'))
}

export const sendemailservice = async ({ to, subject, html, attachments }) => {
  try {
    const raw = buildRawMessage({ to, subject, html, attachments })
    const res = await gmail.users.messages.send({ userId: 'me', requestBody: { raw } })
    console.log('Gmail Send succeeded', res.data.id)
    return { ok: true, id: res.data.id }
  } catch (error) {
    const detail = error?.response?.data?.error?.message || error.message
    console.log('error in send email', detail)
    return new Error('gmail api: ' + detail)
  }
}

export const emitter = new EventEmitter()
emitter.on('sendEmail', (payload) => {
  const { to, subject, html, attachments } = payload || {}
  sendemailservice({ to, subject, html, attachments })
    .catch((e) => console.log('sendEmail listener failed', e?.message))
})