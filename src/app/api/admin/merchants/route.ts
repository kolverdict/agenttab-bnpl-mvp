import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth, withRole } from '@/lib/middleware'

export async function GET(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const roleCheck = withRole(user, ['admin'])
    if (roleCheck) return roleCheck

    const merchants = await prisma.merchant.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        owner: { select: { id: true, email: true, name: true } },
        _count: { select: { endpoints: true, transactions: true } },
      },
    })

    return NextResponse.json({ merchants })
  } catch (error) {
    console.error('Admin list merchants error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
