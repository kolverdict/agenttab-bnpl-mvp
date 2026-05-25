import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'

const confirmSchema = z.object({
  repaymentId: z.string(),
  txHash: z.string(),
})

export async function POST(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const body = await req.json()
    const parsed = confirmSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
    }

    const { repaymentId, txHash } = parsed.data

    const repayment = await prisma.repayment.findFirst({
      where: { id: repaymentId, userId: user.userId },
    })

    if (!repayment) {
      return NextResponse.json({ error: 'Repayment not found' }, { status: 404 })
    }

    if (repayment.status !== 'pending') {
      return NextResponse.json({ error: 'Repayment already processed' }, { status: 400 })
    }

    // Atomic repayment confirmation and balance update
    await prisma.$transaction(async (tx) => {
      // Update repayment
      await tx.repayment.update({
        where: { id: repaymentId },
        data: { status: 'confirmed', txHash },
      })

      // Update credit account balance
      const creditAccount = await tx.creditAccount.findFirst({
        where: { userId: user.userId },
      })

      if (creditAccount) {
        const newBalance = Math.max(0, creditAccount.outstandingBalanceUsdc - repayment.amountUsdc)
        await tx.creditAccount.update({
          where: { id: creditAccount.id },
          data: {
            outstandingBalanceUsdc: newBalance,
            availableCreditUsdc: creditAccount.creditLimitUsdc - newBalance,
          },
        })

        // Create ledger entry
        await tx.ledgerEntry.create({
          data: {
            userId: user.userId,
            entryType: 'payment',
            amountUsdc: repayment.amountUsdc,
            balanceAfterUsdc: newBalance,
            status: 'paid',
          },
        })
      }
    })

    return NextResponse.json({ status: 'confirmed', repaymentId, txHash })
  } catch (error) {
    console.error('Confirm repayment error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
