import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { withAuth, withRole } from '@/lib/middleware'

const updateSchema = z.object({
  status: z.enum(['pending', 'active', 'suspended']),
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

    const updated = await prisma.merchant.update({
      where: { id },
      data: { status: parsed.data.status },
    })

    return NextResponse.json({ merchant: updated })
  } catch (error) {
    console.error('Admin update merchant status error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
