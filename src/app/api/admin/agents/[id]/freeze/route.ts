import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth, withRole } from '@/lib/middleware'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const roleCheck = withRole(user, ['admin'])
    if (roleCheck) return roleCheck

    const { id } = await params

    const agent = await prisma.agent.findUnique({ where: { id } })
    if (!agent) {
      return NextResponse.json({ error: 'Agent not found' }, { status: 404 })
    }

    const updated = await prisma.agent.update({
      where: { id },
      data: { status: 'frozen' },
    })

    await prisma.auditLog.create({
      data: {
        actorType: 'user',
        actorId: user.userId,
        action: 'agent_frozen',
        entityType: 'agent',
        entityId: id,
      },
    })

    return NextResponse.json({ agent: updated })
  } catch (error) {
    console.error('Admin freeze agent error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
