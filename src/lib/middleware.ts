import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, TokenPayload } from './auth'

export async function withAuth(req: NextRequest): Promise<TokenPayload | NextResponse> {
  // Try Authorization header first
  const authHeader = req.headers.get('authorization')
  let token: string | null = null

  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.slice(7)
  }

  // Fallback to cookie
  if (!token) {
    token = req.cookies.get('token')?.value || null
  }

  if (!token) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 })
  }

  const payload = await verifyToken(token)
  if (!payload) {
    return NextResponse.json({ error: 'Invalid or expired token' }, { status: 401 })
  }

  return payload
}

export function withRole(user: TokenPayload, allowedRoles: string[]): NextResponse | null {
  if (!allowedRoles.includes(user.userType)) {
    return NextResponse.json({ error: 'Forbidden: insufficient permissions' }, { status: 403 })
  }
  return null
}
