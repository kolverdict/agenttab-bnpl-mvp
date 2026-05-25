import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'
import { createAuditLog } from '@/lib/audit-logger'

const registerSchema = z.object({
  name: z.string().min(1),
  website: z.string().optional(),
  category: z.string().optional(),
  settlementWallet: z.string().optional(),
})

export async function POST(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const body = await req.json()
    const parsed = registerSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
    }

    const { name, website, category, settlementWallet } = parsed.data

    const merchant = await prisma.merchant.create({
      data: {
        name,
        website,
        category,
        settlementWallet,
        ownerUserId: user.userId,
      },
    })

    // Update user type to merchant
    await prisma.user.update({
      where: { id: user.userId },
      data: { userType: 'merchant' },
    })

    await createAuditLog({
      actorType: 'user',
      actorId: user.userId,
      action: 'merchant_registered',
      entityType: 'merchant',
      entityId: merchant.id,
      metadata: { name },
    })

    return NextResponse.json({ merchant }, { status: 201 })
  } catch (error) {
    console.error('Register merchant error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
