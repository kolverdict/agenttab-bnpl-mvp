import { describe, it, expect, vi, beforeEach } from 'vitest'
import { AgentTabClient } from '@/sdk/index'

describe('AgentTabClient', () => {
  let mockFetch: ReturnType<typeof vi.fn>

  beforeEach(() => {
    mockFetch = vi.fn()
    vi.stubGlobal('fetch', mockFetch)
  })

  describe('constructor', () => {
    it('throws if apiKey is missing', () => {
      expect(() => new AgentTabClient({ apiKey: '', agentId: 'agent-1', baseUrl: 'http://localhost' }))
        .toThrow('apiKey is required')
    })

    it('throws if agentId is missing', () => {
      expect(() => new AgentTabClient({ apiKey: 'key', agentId: '', baseUrl: 'http://localhost' }))
        .toThrow('agentId is required')
    })

    it('throws if baseUrl is missing', () => {
      expect(() => new AgentTabClient({ apiKey: 'key', agentId: 'agent-1', baseUrl: '' }))
        .toThrow('baseUrl is required')
    })

    it('creates client with valid config', () => {
      const client = new AgentTabClient({ apiKey: 'key', agentId: 'agent-1', baseUrl: 'http://localhost' })
      expect(client).toBeInstanceOf(AgentTabClient)
    })
  })

  describe('fetch - non-402 responses', () => {
    it('returns response directly for 200', async () => {
      mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({ data: 'test' }), { status: 200 }))

      const client = new AgentTabClient({ apiKey: 'key', agentId: 'agent-1', baseUrl: 'http://localhost:3000' })
      const result = await client.fetch('http://example.com/api')

      expect(result.status).toBe(200)
      expect(mockFetch).toHaveBeenCalledTimes(1)
    })

    it('returns response directly for 404', async () => {
      mockFetch.mockResolvedValueOnce(new Response('Not found', { status: 404 }))

      const client = new AgentTabClient({ apiKey: 'key', agentId: 'agent-1', baseUrl: 'http://localhost:3000' })
      const result = await client.fetch('http://example.com/api')

      expect(result.status).toBe(404)
    })
  })

  describe('fetch - 402 payment flow', () => {
    it('handles 402 response and processes payment', async () => {
      const paymentRequirement = {
        price: '10.00',
        currency: 'USDC',
        network: 'base',
        receiver: 'merchant-1',
        description: 'API access',
      }

      // First call returns 402
      mockFetch.mockResolvedValueOnce(new Response(JSON.stringify(paymentRequirement), { status: 402 }))
      // Second call to handle-payment-required returns approved
      mockFetch.mockResolvedValueOnce(new Response(
        JSON.stringify({ approved: true, transactionId: 'tx-1' }),
        { status: 200 }
      ))
      // Third call is the retry with payment header
      mockFetch.mockResolvedValueOnce(new Response(JSON.stringify({ result: 'success' }), { status: 200 }))

      const client = new AgentTabClient({
        apiKey: 'test-key',
        agentId: 'agent-1',
        baseUrl: 'http://localhost:3000',
      })
      const result = await client.fetch('http://example.com/api')

      expect(result.status).toBe(200)

      // Verify the handle-payment-required was called
      const handleCalls = mockFetch.mock.calls.filter(
        (call) => typeof call[0] === 'string' && call[0].includes('handle-payment-required')
      )
      expect(handleCalls.length).toBeGreaterThanOrEqual(1)

      const handleBody = JSON.parse(handleCalls[0][1].body)
      expect(handleBody.agentId).toBe('agent-1')
      expect(handleBody.amountUsdc).toBe(10.00)

      // Verify that at least one call includes x-payment header
      const retryCallsWithPayment = mockFetch.mock.calls.filter(
        (call) => call[1]?.headers?.['x-payment']
      )
      expect(retryCallsWithPayment.length).toBeGreaterThanOrEqual(1)
    })

    it('throws when payment is not approved', async () => {
      const paymentRequirement = {
        price: '10.00',
        currency: 'USDC',
        network: 'base',
        receiver: 'merchant-1',
        description: 'API access',
      }

      mockFetch.mockResolvedValueOnce(new Response(JSON.stringify(paymentRequirement), { status: 402 }))
      mockFetch.mockResolvedValueOnce(
        new Response(JSON.stringify({ approved: false, reason: 'insufficient credit' }), { status: 200 })
      )

      const client = new AgentTabClient({
        apiKey: 'test-key',
        agentId: 'agent-1',
        baseUrl: 'http://localhost:3000',
      })

      await expect(client.fetch('http://example.com/api'))
        .rejects.toThrow('Payment not approved')
    })

    it('throws when payment handler returns error', async () => {
      const paymentRequirement = {
        price: '10.00',
        currency: 'USDC',
        network: 'base',
        receiver: 'merchant-1',
        description: 'API access',
      }

      mockFetch.mockResolvedValueOnce(new Response(JSON.stringify(paymentRequirement), { status: 402 }))
      mockFetch.mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Agent not found' }), { status: 404 })
      )

      const client = new AgentTabClient({
        apiKey: 'test-key',
        agentId: 'agent-1',
        baseUrl: 'http://localhost:3000',
      })

      await expect(client.fetch('http://example.com/api'))
        .rejects.toThrow('Payment handling failed')
    })
  })
})
