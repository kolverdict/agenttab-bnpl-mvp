import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { withAuth, withRole } from '@/lib/middleware'

const updateSchema = z.object({
  url: z.string().url().optional(),
  method: z.string().optional(),
  routePattern: z.string().optional(),
  description: z.string().optional(),
  priceUsdc: z.number().positive().optional(),
  network: z.string().optional(),
  token: z.string().optional(),
  bnplAccepted: z.boolean().optional(),
  status: z.enum(['active', 'inactive']).optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const roleCheck = withRole(user, ['merchant', 'admin'])
    if (roleCheck) return roleCheck

    const { id } = await params
    const body = await req.json()
    const parsed = updateSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
    }

    const merchant = await prisma.merchant.findFirst({
      where: { ownerUserId: user.userId },
    })

    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 })
    }

    const endpoint = await prisma.merchantEndpoint.findFirst({
      where: { id, merchantId: merchant.id },
    })

    if (!endpoint) {
      return NextResponse.json({ error: 'Endpoint not found' }, { status: 404 })
    }

    const updated = await prisma.merchantEndpoint.update({
      where: { id },
      data: parsed.data,
    })

    return NextResponse.json({ endpoint: updated })
  } catch (error) {
    console.error('Update endpoint error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
