import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'

export async function GET(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const creditAccount = await prisma.creditAccount.findFirst({
      where: { userId: user.userId },
    })

    if (!creditAccount) {
      return NextResponse.json({ error: 'Credit account not found' }, { status: 404 })
    }

    return NextResponse.json({
      creditLimit: creditAccount.creditLimitUsdc,
      outstandingBalance: creditAccount.outstandingBalanceUsdc,
      availableCredit: creditAccount.availableCreditUsdc,
    })
  } catch (error) {
    console.error('Get credit balance error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
