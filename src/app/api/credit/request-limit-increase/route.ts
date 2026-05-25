import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'

const requestSchema = z.object({
  requestedLimit: z.number().positive(),
  reason: z.string().min(1),
})

export async function POST(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const body = await req.json()
    const parsed = requestSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
    }

    const { requestedLimit, reason } = parsed.data

    await prisma.auditLog.create({
      data: {
        actorType: 'user',
        actorId: user.userId,
        action: 'credit_limit_increase_requested',
        entityType: 'credit_account',
        entityId: user.userId,
        metadata: JSON.stringify({ requestedLimit, reason }),
      },
    })

    return NextResponse.json({ message: 'Limit increase request submitted', requestedLimit })
  } catch (error) {
    console.error('Request limit increase error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
