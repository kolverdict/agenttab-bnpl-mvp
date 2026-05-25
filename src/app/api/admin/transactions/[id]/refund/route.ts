import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth, withRole } from '@/lib/middleware'
import { dispatchWebhook } from '@/lib/webhook-dispatcher'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const roleCheck = withRole(user, ['admin'])
    if (roleCheck) return roleCheck

    const { id } = await params

    const transaction = await prisma.transaction.findUnique({ where: { id } })
    if (!transaction) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
    }

    if (transaction.status === 'refunded') {
      return NextResponse.json({ error: 'Transaction already refunded' }, { status: 400 })
    }

    if (!['completed', 'approved'].includes(transaction.status)) {
      return NextResponse.json({ error: 'Only completed or approved transactions can be refunded' }, { status: 400 })
    }

    // Update transaction status
    await prisma.transaction.update({
      where: { id },
      data: { status: 'refunded' },
    })

    // Update credit account
    const creditAccount = await prisma.creditAccount.findFirst({
      where: { userId: transaction.userId },
    })

    if (creditAccount) {
      const newBalance = Math.max(0, creditAccount.outstandingBalanceUsdc - transaction.amountUsdc)
      await prisma.creditAccount.update({
        where: { id: creditAccount.id },
        data: {
          outstandingBalanceUsdc: newBalance,
          availableCreditUsdc: creditAccount.creditLimitUsdc - newBalance,
        },
      })

      // Create refund ledger entry
      await prisma.ledgerEntry.create({
        data: {
          transactionId: id,
          userId: transaction.userId,
          entryType: 'adjustment',
          amountUsdc: -transaction.amountUsdc,
          balanceAfterUsdc: newBalance,
          status: 'paid',
        },
      })
    }

    // Audit log
    await prisma.auditLog.create({
      data: {
        actorType: 'user',
        actorId: user.userId,
        action: 'transaction_refunded',
        entityType: 'transaction',
        entityId: id,
        metadata: JSON.stringify({ amountUsdc: transaction.amountUsdc }),
      },
    })

    // Dispatch refund webhook
    if (transaction.merchantId) {
      const merchant = await prisma.merchant.findUnique({ where: { id: transaction.merchantId } })
      if (merchant?.webhookUrl && merchant?.webhookSecret) {
        void dispatchWebhook(merchant.webhookUrl, merchant.webhookSecret, 'refund.created', {
          transactionId: id,
          amountUsdc: transaction.amountUsdc,
          merchantId: transaction.merchantId,
        })
      }
    }

    return NextResponse.json({ status: 'refunded', transactionId: id })
  } catch (error) {
    console.error('Admin refund transaction error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
