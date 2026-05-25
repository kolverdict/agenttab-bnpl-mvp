import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const { id } = await params

    const agent = await prisma.agent.findFirst({ where: { id, userId: user.userId } })
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    const policy = await prisma.agentPolicy.findUnique({ where: { agentId: id } })
    if (!policy) {
      return NextResponse.json({ error: 'Policy not found' }, { status: 404 })
    }

    return NextResponse.json({ policy })
  } catch (error) {
    console.error('Get policy error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

const updatePolicySchema = z.object({
  dailyLimitUsdc: z.number().positive().optional(),
  monthlyLimitUsdc: z.number().positive().optional(),
  singleTxLimitUsdc: z.number().positive().optional(),
  humanApprovalAboveUsdc: z.number().positive().optional(),
  allowedNetworks: z.string().optional(),
  allowedTokens: z.string().optional(),
  allowedCategories: z.string().optional(),
  allowedMerchants: z.string().optional(),
  blockedMerchants: z.string().optional(),
  autoPayEnabled: z.boolean().optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const { id } = await params
    const body = await req.json()
    const parsed = updatePolicySchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
    }

    const agent = await prisma.agent.findFirst({ where: { id, userId: user.userId } })
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    const policy = await prisma.agentPolicy.update({
      where: { agentId: id },
      data: parsed.data,
    })

    return NextResponse.json({ policy })
  } catch (error) {
    console.error('Update policy error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
