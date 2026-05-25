import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/prisma', () => ({
  prisma: {
    transaction: {
      count: vi.fn(),
      updateMany: vi.fn(),
    },
  },
}))

import { MAX_RETRIES, EXPIRY_DURATION_MS, checkRetryLimit, expireStaleTransactions } from '@/lib/transaction-timeout'
import { prisma } from '@/lib/prisma'

describe('transaction-timeout', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('constants', () => {
    it('MAX_RETRIES is 3', () => {
      expect(MAX_RETRIES).toBe(3)
    })

    it('EXPIRY_DURATION_MS is 1 hour', () => {
      expect(EXPIRY_DURATION_MS).toBe(3600000)
    })
  })

  describe('checkRetryLimit', () => {
    it('returns allowed=true when count is below MAX_RETRIES', async () => {
      vi.mocked(prisma.transaction.count).mockResolvedValue(1)

      const result = await checkRetryLimit('idem-key-1')

      expect(result).toEqual({ allowed: true, count: 1 })
      expect(prisma.transaction.count).toHaveBeenCalledWith({
        where: { idempotencyKey: 'idem-key-1' },
      })
    })

    it('returns allowed=false when count equals MAX_RETRIES', async () => {
      vi.mocked(prisma.transaction.count).mockResolvedValue(3)

      const result = await checkRetryLimit('idem-key-1')

      expect(result).toEqual({ allowed: false, count: 3 })
    })

    it('returns allowed=true when count is 0', async () => {
      vi.mocked(prisma.transaction.count).mockResolvedValue(0)

      const result = await checkRetryLimit('new-key')

      expect(result).toEqual({ allowed: true, count: 0 })
    })
  })

  describe('expireStaleTransactions', () => {
    it('calls updateMany with correct criteria', async () => {
      vi.mocked(prisma.transaction.updateMany).mockResolvedValue({ count: 5 })

      const result = await expireStaleTransactions()

      expect(result).toBe(5)
      expect(prisma.transaction.updateMany).toHaveBeenCalledWith({
        where: {
          status: { in: ['pending', 'approved'] },
          createdAt: { lt: expect.any(Date) },
        },
        data: { status: 'expired' },
      })
    })

    it('returns 0 when no stale transactions exist', async () => {
      vi.mocked(prisma.transaction.updateMany).mockResolvedValue({ count: 0 })

      const result = await expireStaleTransactions()

      expect(result).toBe(0)
    })
  })
})
