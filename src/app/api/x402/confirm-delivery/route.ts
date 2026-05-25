import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'

const confirmSchema = z.object({
  transactionId: z.string(),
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

    const { transactionId } = parsed.data

    const transaction = await prisma.transaction.findFirst({
      where: { id: transactionId, userId: user.userId },
    })

    if (!transaction) {
      return NextResponse.json({ error: 'Transaction not found' }, { status: 404 })
    }

    await prisma.transaction.update({
      where: { id: transactionId },
      data: { status: 'completed' },
    })

    await prisma.auditLog.create({
      data: {
        actorType: 'user',
        actorId: user.userId,
        action: 'delivery_confirmed',
        entityType: 'transaction',
        entityId: transactionId,
      },
    })

    return NextResponse.json({ status: 'confirmed', transactionId })
  } catch (error) {
    console.error('Confirm delivery error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
