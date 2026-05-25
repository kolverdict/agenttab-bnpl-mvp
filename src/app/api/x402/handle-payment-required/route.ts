import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'
import { evaluatePolicy } from '@/lib/policy-engine'
import { evaluateCreditDecision } from '@/lib/credit-engine'
import { sanitizeMetadata } from '@/lib/metadata-filter'
import { dispatchWebhook } from '@/lib/webhook-dispatcher'
import { checkRetryLimit } from '@/lib/transaction-timeout'

const paymentSchema = z.object({
  agentId: z.string(),
  merchantId: z.string(),
  endpointId: z.string().optional(),
  amountUsdc: z.number().positive(),
  network: z.string().default('base'),
  token: z.string().default('USDC'),
  paymentRequirementHash: z.string().optional(),
  resourceRequestHash: z.string().optional(),
  idempotencyKey: z.string(),
})

export async function POST(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const body = await req.json()
    const parsed = paymentSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
    }

    const data = parsed.data

    // Sanitize transaction description/metadata, not the hashes
    const description = `Payment of ${data.amountUsdc} USDC to merchant ${data.merchantId}`
    const sanitized = sanitizeMetadata(description)

    if (sanitized.blocked) {
      return NextResponse.json(
        { error: 'Transaction blocked: suspicious content detected', reasons: sanitized.reasons },
        { status: 400 }
      )
    }

    const sanitizedPaymentRequirementHash = data.paymentRequirementHash
    const sanitizedResourceRequestHash = data.resourceRequestHash

    // Get agent with policy
    const agent = await prisma.agent.findFirst({
      where: { id: data.agentId, userId: user.userId },
      include: { policy: true },
    })
    if (!agent || !agent.policy) {
      return NextResponse.json({ error: 'Agent not found or has no policy' }, { status: 404 })
    }

    // Get credit account
    const creditAccount = await prisma.creditAccount.findFirst({
      where: { userId: user.userId },
    })
    if (!creditAccount) {
      return NextResponse.json({ error: 'No credit account found' }, { status: 404 })
    }

    // Check for duplicate transaction
    const existingTx = await prisma.transaction.findUnique({
      where: { idempotencyKey: data.idempotencyKey },
    })
    const isDuplicate = !!existingTx

    // Check retry limit
    const retryCheck = await checkRetryLimit(data.idempotencyKey)
    if (!retryCheck.allowed) {
      return NextResponse.json(
        { error: 'Retry limit exceeded for this transaction', retryCount: retryCheck.count },
        { status: 429 }
      )
    }

    // Calculate daily and monthly spend
    const now = new Date()
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)

    const dailyTransactions = await prisma.transaction.aggregate({
      where: {
        agentId: data.agentId,
        status: { in: ['approved', 'completed'] },
        createdAt: { gte: startOfDay },
      },
      _sum: { amountUsdc: true },
    })

    const monthlyTransactions = await prisma.transaction.aggregate({
      where: {
        agentId: data.agentId,
        status: { in: ['approved', 'completed'] },
        createdAt: { gte: startOfMonth },
      },
      _sum: { amountUsdc: true },
    })

    const dailySpend = dailyTransactions._sum.amountUsdc || 0
    const monthlySpend = monthlyTransactions._sum.amountUsdc || 0

    // Run policy engine
    const policyResult = evaluatePolicy({
      agent: { id: agent.id, status: agent.status, bnplEnabled: agent.bnplEnabled },
      policy: agent.policy,
      transaction: {
        amountUsdc: data.amountUsdc,
        network: data.network,
        token: data.token,
        merchantId: data.merchantId,
      },
      dailySpendSoFar: dailySpend,
      monthlySpendSoFar: monthlySpend,
    })

    if (!policyResult.approved) {
      // Create rejected transaction
      const transaction = await prisma.transaction.create({
        data: {
          userId: user.userId,
          agentId: data.agentId,
          merchantId: data.merchantId,
          endpointId: data.endpointId,
          amountUsdc: data.amountUsdc,
          network: data.network,
          paymentRequirementHash: sanitizedPaymentRequirementHash,
          resourceRequestHash: sanitizedResourceRequestHash,
          idempotencyKey: data.idempotencyKey,
          status: 'rejected',
          rejectionReason: policyResult.reason,
        },
      })
      return NextResponse.json({ approved: false, reason: policyResult.reason, transactionId: transaction.id })
    }

    // Get merchant status
    const merchant = await prisma.merchant.findUnique({ where: { id: data.merchantId } })
    const merchantStatus = merchant?.status || 'active'

    // Get actual user status from the database
    const dbUser = await prisma.user.findUnique({ where: { id: user.userId } })
    if (!dbUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Check overdue invoices
    const overdueEntry = await prisma.ledgerEntry.findFirst({
      where: { userId: user.userId, status: 'overdue' },
    })

    // Run credit engine
    const creditResult = evaluateCreditDecision({
      user: { id: user.userId, status: dbUser.status },
      creditAccount: {
        status: creditAccount.status,
        creditLimitUsdc: creditAccount.creditLimitUsdc,
        outstandingBalanceUsdc: creditAccount.outstandingBalanceUsdc,
        availableCreditUsdc: creditAccount.availableCreditUsdc,
      },
      transaction: {
        amountUsdc: data.amountUsdc,
        merchantId: data.merchantId,
        idempotencyKey: data.idempotencyKey,
      },
      dailySpend,
      monthlySpend,
      dailyLimit: agent.policy.dailyLimitUsdc,
      monthlyLimit: agent.policy.monthlyLimitUsdc,
      hasOverdueInvoice: !!overdueEntry,
      isDuplicate,
      merchantStatus,
    })

    if (!creditResult.approved) {
      const transaction = await prisma.transaction.create({
        data: {
          userId: user.userId,
          agentId: data.agentId,
          merchantId: data.merchantId,
          endpointId: data.endpointId,
          amountUsdc: data.amountUsdc,
          network: data.network,
          paymentRequirementHash: sanitizedPaymentRequirementHash,
          resourceRequestHash: sanitizedResourceRequestHash,
          idempotencyKey: data.idempotencyKey,
          status: 'rejected',
          rejectionReason: creditResult.reason,
        },
      })
      return NextResponse.json({ approved: false, reason: creditResult.reason, transactionId: transaction.id })
    }

    // If requires human approval
    if (policyResult.requiresApproval) {
      const transaction = await prisma.transaction.create({
        data: {
          userId: user.userId,
          agentId: data.agentId,
          merchantId: data.merchantId,
          endpointId: data.endpointId,
          amountUsdc: data.amountUsdc,
          network: data.network,
          paymentRequirementHash: sanitizedPaymentRequirementHash,
          resourceRequestHash: sanitizedResourceRequestHash,
          idempotencyKey: data.idempotencyKey,
          status: 'pending',
        },
      })

      const approval = await prisma.approval.create({
        data: {
          transactionId: transaction.id,
          userId: user.userId,
          agentId: data.agentId,
          amountUsdc: data.amountUsdc,
          reason: policyResult.reason,
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      })

      return NextResponse.json({
        approved: true,
        requiresApproval: true,
        transactionId: transaction.id,
        approvalId: approval.id,
        reason: policyResult.reason,
      })
    }

    // Approved - create transaction and update credit atomically
    const result = await prisma.$transaction(async (tx) => {
      const transaction = await tx.transaction.create({
        data: {
          userId: user.userId,
          agentId: data.agentId,
          merchantId: data.merchantId,
          endpointId: data.endpointId,
          amountUsdc: data.amountUsdc,
          network: data.network,
          paymentRequirementHash: sanitizedPaymentRequirementHash,
          resourceRequestHash: sanitizedResourceRequestHash,
          idempotencyKey: data.idempotencyKey,
          status: 'approved',
        },
      })

      // Re-read the credit account inside the transaction for atomicity
      const currentAccount = await tx.creditAccount.findFirstOrThrow({
        where: { id: creditAccount.id },
      })

      const newBalance = currentAccount.outstandingBalanceUsdc + data.amountUsdc
      await tx.creditAccount.update({
        where: { id: currentAccount.id },
        data: {
          outstandingBalanceUsdc: newBalance,
          availableCreditUsdc: currentAccount.creditLimitUsdc - newBalance,
        },
      })

      await tx.ledgerEntry.create({
        data: {
          transactionId: transaction.id,
          userId: user.userId,
          entryType: 'charge',
          amountUsdc: data.amountUsdc,
          balanceAfterUsdc: newBalance,
          dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          status: 'pending',
        },
      })

      return { transaction, newBalance }
    })

    // Dispatch webhook if merchant has a webhook URL
    if (merchant?.webhookUrl && merchant?.webhookSecret) {
      void dispatchWebhook(merchant.webhookUrl, merchant.webhookSecret, 'payment.received', {
        transactionId: result.transaction.id,
        amountUsdc: data.amountUsdc,
        agentId: data.agentId,
        merchantId: data.merchantId,
      })
    }

    return NextResponse.json({
      approved: true,
      transactionId: result.transaction.id,
      amountUsdc: data.amountUsdc,
      newBalance: result.newBalance,
    })
  } catch (error) {
    console.error('Handle payment required error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
