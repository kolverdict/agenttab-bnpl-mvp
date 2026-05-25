import { prisma } from './prisma'

export const MAX_RETRIES = 3
export const EXPIRY_DURATION_MS = 60 * 60 * 1000 // 1 hour

export async function checkRetryLimit(
  idempotencyKey: string
): Promise<{ allowed: boolean; count: number }> {
  const count = await prisma.transaction.count({
    where: { idempotencyKey },
  })

  return {
    allowed: count < MAX_RETRIES,
    count,
  }
}

export async function expireStaleTransactions(): Promise<number> {
  const cutoff = new Date(Date.now() - EXPIRY_DURATION_MS)

  const result = await prisma.transaction.updateMany({
    where: {
      status: { in: ['pending', 'approved'] },
      createdAt: { lt: cutoff },
    },
    data: { status: 'expired' },
  })

  return result.count
}
