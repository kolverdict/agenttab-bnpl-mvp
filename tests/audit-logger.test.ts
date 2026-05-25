import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/prisma', () => ({
  prisma: {
    auditLog: {
      create: vi.fn().mockResolvedValue({
        id: 'audit-1',
        actorType: 'user',
        actorId: 'user-1',
        action: 'test_action',
        entityType: 'agent',
        entityId: 'agent-1',
        metadata: null,
        ipAddress: null,
        createdAt: new Date(),
      }),
    },
  },
}))

import { createAuditLog } from '@/lib/audit-logger'
import { prisma } from '@/lib/prisma'

describe('audit-logger', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('calls prisma.auditLog.create with correct data', async () => {
    await createAuditLog({
      actorType: 'user',
      actorId: 'user-1',
      action: 'agent_created',
      entityType: 'agent',
      entityId: 'agent-1',
    })

    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorType: 'user',
        actorId: 'user-1',
        action: 'agent_created',
        entityType: 'agent',
        entityId: 'agent-1',
        metadata: null,
        ipAddress: null,
      },
    })
  })

  it('stringifies metadata when provided', async () => {
    await createAuditLog({
      actorType: 'admin',
      actorId: 'admin-1',
      action: 'user_status_changed',
      entityType: 'user',
      entityId: 'user-1',
      metadata: { newStatus: 'suspended' },
    })

    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorType: 'admin',
        actorId: 'admin-1',
        action: 'user_status_changed',
        entityType: 'user',
        entityId: 'user-1',
        metadata: JSON.stringify({ newStatus: 'suspended' }),
        ipAddress: null,
      },
    })
  })

  it('includes ipAddress when provided', async () => {
    await createAuditLog({
      actorType: 'system',
      actorId: 'system',
      action: 'cleanup',
      entityType: 'transaction',
      entityId: 'tx-1',
      ipAddress: '192.168.1.1',
    })

    expect(prisma.auditLog.create).toHaveBeenCalledWith({
      data: {
        actorType: 'system',
        actorId: 'system',
        action: 'cleanup',
        entityType: 'transaction',
        entityId: 'tx-1',
        metadata: null,
        ipAddress: '192.168.1.1',
      },
    })
  })

  it('returns the created audit log entry', async () => {
    const result = await createAuditLog({
      actorType: 'user',
      actorId: 'user-1',
      action: 'test',
      entityType: 'agent',
      entityId: 'agent-1',
    })

    expect(result).toHaveProperty('id', 'audit-1')
    expect(result).toHaveProperty('actorType', 'user')
  })
})
