import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'
import { createAuditLog } from '@/lib/audit-logger'

const createAgentSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const body = await req.json()
    const parsed = createAgentSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
    }

    const { name, description } = parsed.data

    const agent = await prisma.agent.create({
      data: {
        name,
        description,
        userId: user.userId,
        policy: {
          create: {
            dailyLimitUsdc: 100,
            monthlyLimitUsdc: 1000,
            singleTxLimitUsdc: 50,
            humanApprovalAboveUsdc: 25,
            allowedNetworks: '[]',
            allowedTokens: '[]',
            allowedCategories: '[]',
            allowedMerchants: '[]',
            blockedMerchants: '[]',
            autoPayEnabled: true,
          },
        },
      },
      include: { policy: true },
    })

    await createAuditLog({
      actorType: 'user',
      actorId: user.userId,
      action: 'agent_created',
      entityType: 'agent',
      entityId: agent.id,
      metadata: { name },
    })

    return NextResponse.json({ agent }, { status: 201 })
  } catch (error) {
    console.error('Create agent error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const agents = await prisma.agent.findMany({
      where: { userId: user.userId },
      include: { policy: true },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ agents })
  } catch (error) {
    console.error('List agents error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
