import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { withAuth, withRole } from '@/lib/middleware'
import { createAuditLog } from '@/lib/audit-logger'

const updateSchema = z.object({
  creditLimitUsdc: z.number().positive(),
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

    const creditAccount = await prisma.creditAccount.findFirst({
      where: { userId: id },
    })

    if (!creditAccount) {
      return NextResponse.json({ error: 'Credit account not found' }, { status: 404 })
    }

    const updated = await prisma.creditAccount.update({
      where: { id: creditAccount.id },
      data: {
        creditLimitUsdc: parsed.data.creditLimitUsdc,
        availableCreditUsdc: parsed.data.creditLimitUsdc - creditAccount.outstandingBalanceUsdc,
      },
    })

    await createAuditLog({
      actorType: 'admin',
      actorId: user.userId,
      action: 'credit_limit_changed',
      entityType: 'credit_account',
      entityId: creditAccount.id,
      metadata: { newLimit: parsed.data.creditLimitUsdc, userId: id },
    })

    return NextResponse.json({ creditAccount: updated })
  } catch (error) {
    console.error('Admin update credit limit error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
