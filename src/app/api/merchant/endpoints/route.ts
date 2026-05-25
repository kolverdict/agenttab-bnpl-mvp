import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { withAuth, withRole } from '@/lib/middleware'

const createSchema = z.object({
  url: z.string().url(),
  method: z.string().default('GET'),
  routePattern: z.string().optional(),
  description: z.string().optional(),
  priceUsdc: z.number().positive(),
  network: z.string().default('base'),
  token: z.string().default('USDC'),
  bnplAccepted: z.boolean().default(true),
})

export async function POST(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const roleCheck = withRole(user, ['merchant', 'admin'])
    if (roleCheck) return roleCheck

    const body = await req.json()
    const parsed = createSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
    }

    const merchant = await prisma.merchant.findFirst({
      where: { ownerUserId: user.userId },
    })

    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 })
    }

    const endpoint = await prisma.merchantEndpoint.create({
      data: {
        ...parsed.data,
        merchantId: merchant.id,
      },
    })

    return NextResponse.json({ endpoint }, { status: 201 })
  } catch (error) {
    console.error('Create endpoint error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const roleCheck = withRole(user, ['merchant', 'admin'])
    if (roleCheck) return roleCheck

    const merchant = await prisma.merchant.findFirst({
      where: { ownerUserId: user.userId },
    })

    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 })
    }

    const endpoints = await prisma.merchantEndpoint.findMany({
      where: { merchantId: merchant.id },
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json({ endpoints })
  } catch (error) {
    console.error('List endpoints error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
