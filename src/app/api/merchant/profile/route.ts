import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { withAuth, withRole } from '@/lib/middleware'

export async function GET(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const roleCheck = withRole(user, ['merchant', 'admin'])
    if (roleCheck) return roleCheck

    const merchant = await prisma.merchant.findFirst({
      where: { ownerUserId: user.userId },
      include: { endpoints: true },
    })

    if (!merchant) {
      return NextResponse.json({ error: 'Merchant profile not found' }, { status: 404 })
    }

    return NextResponse.json({ merchant })
  } catch (error) {
    console.error('Get merchant profile error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  website: z.string().optional(),
  category: z.string().optional(),
  settlementWallet: z.string().optional(),
})

export async function PATCH(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const roleCheck = withRole(user, ['merchant', 'admin'])
    if (roleCheck) return roleCheck

    const body = await req.json()
    const parsed = updateSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
    }

    const merchant = await prisma.merchant.findFirst({
      where: { ownerUserId: user.userId },
    })

    if (!merchant) {
      return NextResponse.json({ error: 'Merchant profile not found' }, { status: 404 })
    }

    const updated = await prisma.merchant.update({
      where: { id: merchant.id },
      data: parsed.data,
    })

    return NextResponse.json({ merchant: updated })
  } catch (error) {
    console.error('Update merchant profile error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
