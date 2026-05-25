import { SignJWT, jwtVerify } from 'jose'
import bcrypt from 'bcryptjs'

// WARNING: The fallback secret is only acceptable for local development.
// In production, JWT_SECRET must always be set via environment variables.
if (!process.env.JWT_SECRET && process.env.NODE_ENV === 'production') {
  throw new Error('JWT_SECRET environment variable must be set in production')
}

const secret = new TextEncoder().encode(process.env.JWT_SECRET || 'dev-secret-change-in-production')

export interface TokenPayload {
  userId: string
  email: string
  userType: string
}

export async function signToken(payload: TokenPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret)
}

export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, secret)
    return {
      userId: payload.userId as string,
      email: payload.email as string,
      userType: payload.userType as string,
    }
  } catch {
    return null
  }
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function comparePassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}
