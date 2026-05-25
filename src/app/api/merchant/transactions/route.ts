import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth, withRole } from '@/lib/middleware'

export async function GET(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const roleCheck = withRole(user, ['merchant', 'admin'])
    if (roleCheck) return roleCheck

    const merchant = await prisma.merchant.findFirst({
      where: { ownerUserId: user.userId },
    })

    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 })
    }

    const transactions = await prisma.transaction.findMany({
      where: { merchantId: merchant.id },
      orderBy: { createdAt: 'desc' },
      include: { user: { select: { id: true, name: true, email: true } } },
    })

    return NextResponse.json({ transactions })
  } catch (error) {
    console.error('Get merchant transactions error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
