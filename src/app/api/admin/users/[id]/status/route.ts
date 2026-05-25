import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { withAuth, withRole } from '@/lib/middleware'
import { createAuditLog } from '@/lib/audit-logger'

const updateSchema = z.object({
  status: z.enum(['active', 'suspended', 'pending']),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const roleCheck = withRole(user, ['admin'])
    if (roleCheck) return roleCheck

    const { id } = await params
    const body = await req.json()
    const parsed = updateSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { status: parsed.data.status },
      select: { id: true, email: true, name: true, status: true },
    })

    await createAuditLog({
      actorType: 'admin',
      actorId: user.userId,
      action: 'user_status_changed',
      entityType: 'user',
      entityId: id,
      metadata: { newStatus: parsed.data.status },
    })

    return NextResponse.json({ user: updated })
  } catch (error) {
    console.error('Admin update user status error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
