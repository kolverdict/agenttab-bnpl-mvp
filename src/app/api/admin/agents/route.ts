import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth, withRole } from '@/lib/middleware'

export async function GET(req: NextRequest) {
  const authResult = await withAuth(req)
  if (authResult instanceof NextResponse) return authResult
  const user = authResult
  const roleCheck = withRole(user, ['admin'])
  if (roleCheck) return roleCheck

  const agents = await prisma.agent.findMany({
    include: { user: { select: { email: true, name: true } }, policy: true },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json({ agents })
}
