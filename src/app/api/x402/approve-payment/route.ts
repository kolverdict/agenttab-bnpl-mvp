import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'
import { createAuditLog } from '@/lib/audit-logger'

const approveSchema = z.object({
  approvalId: z.string(),
  decision: z.enum(['approved', 'rejected']),
})

export async function POST(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const body = await req.json()
    const parsed = approveSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
    }

    const { approvalId, decision } = parsed.data

    const approval = await prisma.approval.findFirst({
      where: { id: approvalId, userId: user.userId },
      include: { transaction: true },
    })

    if (!approval) {
      return NextResponse.json({ error: 'Approval not found' }, { status: 404 })
    }

    if (approval.status !== 'pending') {
      return NextResponse.json({ error: 'Approval already processed' }, { status: 400 })
    }

    // Check if approval has expired
    if (approval.expiresAt && new Date(approval.expiresAt) < new Date()) {
      await prisma.approval.update({
        where: { id: approvalId },
        data: { status: 'expired' },
      })
      return NextResponse.json({ error: 'Approval has expired' }, { status: 400 })
    }

    // Update approval status
    await prisma.approval.update({
      where: { id: approvalId },
      data: { status: decision },
    })

    if (decision === 'approved') {
      // Proceed with payment - atomic credit update
      await prisma.$transaction(async (tx) => {
        await tx.transaction.update({
          where: { id: approval.transactionId },
          data: { status: 'approved' },
        })

        const creditAccount = await tx.creditAccount.findFirst({
          where: { userId: user.userId },
        })

        if (creditAccount) {
          const newBalance = creditAccount.outstandingBalanceUsdc + approval.amountUsdc
          await tx.creditAccount.update({
            where: { id: creditAccount.id },
            data: {
              outstandingBalanceUsdc: newBalance,
              availableCreditUsdc: creditAccount.creditLimitUsdc - newBalance,
            },
          })

          await tx.ledgerEntry.create({
            data: {
              transactionId: approval.transactionId,
              userId: user.userId,
              entryType: 'charge',
              amountUsdc: approval.amountUsdc,
              balanceAfterUsdc: newBalance,
              dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
              status: 'pending',
            },
          })
        }
      })

      await createAuditLog({
        actorType: 'user',
        actorId: user.userId,
        action: 'transaction_approved',
        entityType: 'transaction',
        entityId: approval.transactionId,
        metadata: { decision: 'approved' },
      })

      return NextResponse.json({ status: 'approved', transactionId: approval.transactionId })
    } else {
      // Rejected
      await prisma.transaction.update({
        where: { id: approval.transactionId },
        data: { status: 'rejected', rejectionReason: 'Rejected by user' },
      })

      await createAuditLog({
        actorType: 'user',
        actorId: user.userId,
        action: 'transaction_rejected',
        entityType: 'transaction',
        entityId: approval.transactionId,
        metadata: { decision: 'rejected' },
      })

      return NextResponse.json({ status: 'rejected', transactionId: approval.transactionId })
    }
  } catch (error) {
    console.error('Approve payment error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
