import jwt from 'jsonwebtoken'
import blacklistmodel from '../DB/models/blacklist.model.js'
import { verifyToken } from '../utils/token.utils.js'

const verifyForSignOut = (data, sk) => {
    if (!sk) throw new Error('Missing sign-out token verification key')
    try {
        return verifyToken({ data, sk })
    } catch (error) {
        if (error instanceof jwt.TokenExpiredError) return null
        throw error
    }
}

export const signOutSession = async (req, res) => {
    const { accesstoken, refreshtoken } = req.headers
    let tokens
    try {
        tokens = [
            verifyForSignOut(accesstoken, process.env.JWT_ACCESS_TOKEN_SECRETKEY_LOGIN),
            verifyForSignOut(refreshtoken, process.env.JWT_REFRESH_TOKEN_SECRETKEY_LOGIN)
        ].filter((token) => token !== null)
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            return res.status(401).json({ message: 'Invalid token' })
        }
        throw error
    }

    const active = new Map()
    for (const token of tokens) {
        if (typeof token.jti !== 'string' || !token.jti || !Number.isFinite(token.exp)) {
            return res.status(401).json({ message: 'Invalid token' })
        }
        active.set(token.jti, { tokenid: token.jti, expirydata: token.exp })
    }

    if (!active.size) return res.status(200).json({ message: 'already logout' })

    const blacklisted = await blacklistmodel.findAll({
        where: { tokenid: [...active.keys()] },
        attributes: ['tokenid']
    })
    for (const token of blacklisted) active.delete(token.tokenid)
    if (!active.size) return res.status(200).json({ message: 'already logout' })

    await blacklistmodel.bulkCreate([...active.values()])
    return res.status(200).json({ message: 'logout susseccfully' })
}