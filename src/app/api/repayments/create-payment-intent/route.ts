import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { withAuth } from '@/lib/middleware'

const createSchema = z.object({
  amountUsdc: z.number().positive(),
})

export async function POST(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const body = await req.json()
    const parsed = createSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
    }

    const { amountUsdc } = parsed.data

    const repayment = await prisma.repayment.create({
      data: {
        userId: user.userId,
        amountUsdc,
        status: 'pending',
      },
    })

    return NextResponse.json({ repayment }, { status: 201 })
  } catch (error) {
    console.error('Create payment intent error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
