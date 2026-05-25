import { NextRequest, NextResponse } from 'next/server'
import { withAuth, withRole } from '@/lib/middleware'
import { expireStaleTransactions } from '@/lib/transaction-timeout'
import { createAuditLog } from '@/lib/audit-logger'

export async function POST(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const roleCheck = withRole(user, ['admin'])
    if (roleCheck) return roleCheck

    const expiredCount = await expireStaleTransactions()

    await createAuditLog({
      actorType: 'admin',
      actorId: user.userId,
      action: 'cleanup_expired_transactions',
      entityType: 'transaction',
      entityId: 'batch',
      metadata: { expiredCount },
    })

    return NextResponse.json({ expiredCount })
  } catch (error) {
    console.error('Cleanup expired transactions error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
