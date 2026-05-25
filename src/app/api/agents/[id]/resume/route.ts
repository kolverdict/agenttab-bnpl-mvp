import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'
import { createAuditLog } from '@/lib/audit-logger'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const { id } = await params

    const existing = await prisma.agent.findFirst({ where: { id, userId: user.userId } })
    if (!existing) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    const agent = await prisma.agent.update({
      where: { id },
      data: { status: 'active' },
    })

    await createAuditLog({
      actorType: 'user',
      actorId: user.userId,
      action: 'agent_resumed',
      entityType: 'agent',
      entityId: id,
    })

    return NextResponse.json({ agent })
  } catch (error) {
    console.error('Resume agent error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
