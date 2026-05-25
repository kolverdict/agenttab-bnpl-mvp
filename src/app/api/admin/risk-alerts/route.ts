import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { withAuth, withRole } from '@/lib/middleware'

export async function GET(req: NextRequest) {
  try {
    const authResult = await withAuth(req)
    if (authResult instanceof NextResponse) return authResult
    const user = authResult

    const roleCheck = withRole(user, ['admin'])
    if (roleCheck) return roleCheck

    // Transactions with unusual patterns:
    // 1. Amount > $100
    const highValueTx = await prisma.transaction.findMany({
      where: { amountUsdc: { gt: 100 } },
      orderBy: { createdAt: 'desc' },
      take: 50,
      include: {
        user: { select: { id: true, email: true, name: true } },
        agent: { select: { id: true, name: true } },
      },
    })

    // 2. Multiple transactions from same agent in short time (last hour)
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000)
    const recentTx = await prisma.transaction.findMany({
      where: { createdAt: { gte: oneHourAgo } },
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, email: true, name: true } },
        agent: { select: { id: true, name: true } },
      },
    })

    // Group by agent and flag those with multiple
    const agentGroups: Record<string, typeof recentTx> = {}
    for (const tx of recentTx) {
      if (tx.agentId) {
        if (!agentGroups[tx.agentId]) agentGroups[tx.agentId] = []
        agentGroups[tx.agentId].push(tx)
      }
    }

    const rapidFireAlerts = Object.entries(agentGroups)
      .filter(([, txs]) => txs.length > 3)
      .map(([agentId, txs]) => ({
        type: 'rapid_fire',
        agentId,
        agentName: txs[0].agent?.name,
        transactionCount: txs.length,
        transactions: txs,
      }))

    return NextResponse.json({
      alerts: {
        highValue: highValueTx.map(tx => ({ type: 'high_value', ...tx })),
        rapidFire: rapidFireAlerts,
      },
      totalAlerts: highValueTx.length + rapidFireAlerts.length,
    })
  } catch (error) {
    console.error('Admin risk alerts error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
