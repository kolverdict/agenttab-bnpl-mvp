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

    const completedTransactions = await prisma.transaction.findMany({
      where: { merchantId: merchant.id, status: 'completed' },
      orderBy: { createdAt: 'desc' },
    })

    const totalSettled = completedTransactions.reduce((sum, tx) => sum + tx.amountUsdc, 0)

    return NextResponse.json({
      merchant: { id: merchant.id, name: merchant.name },
      totalSettled,
      transactionCount: completedTransactions.length,
      transactions: completedTransactions,
    })
  } catch (error) {
    console.error('Get settlements error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
