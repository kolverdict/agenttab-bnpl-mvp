import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'

export async function GET(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const entries = await prisma.ledgerEntry.findMany({
      where: { userId: user.userId },
      orderBy: { createdAt: 'desc' },
      include: { transaction: true },
    })

    return NextResponse.json({ entries })
  } catch (error) {
    console.error('Get ledger error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
