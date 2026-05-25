import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'

export async function GET(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const repayments = await prisma.repayment.findMany({
      where: { userId: user.userId },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ repayments })
  } catch (error) {
    console.error('Get repayments error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
