import { describe, it, expect, vi } from 'vitest'
import { agentTabMerchantMiddleware } from '@/lib/merchant-middleware'

function createMockReq(method: string, path: string, headers: Record<string, string> = {}) {
  return { method, path, headers }
}

function createMockRes() {
  const jsonFn = vi.fn()
  const statusFn = vi.fn(() => ({ json: jsonFn }))
  return { status: statusFn, _json: jsonFn, _status: statusFn }
}

describe('agentTabMerchantMiddleware', () => {
  const config = {
    routes: {
      'GET /api/weather': {
        price: '0.001',
        currency: 'USDC',
        network: 'base',
        description: 'Premium weather data',
        bnplAccepted: true,
      },
      'POST /api/analyze': {
        price: '0.01',
        currency: 'USDC',
        network: 'base',
        description: 'AI analysis',
      },
    },
  }

  const middleware = agentTabMerchantMiddleware(config)

  it('returns 402 for configured routes without payment', () => {
    const req = createMockReq('GET', '/api/weather')
    const res = createMockRes()
    const next = vi.fn()

    middleware(req, res, next)

    expect(res._status).toHaveBeenCalledWith(402)
    expect(res._json).toHaveBeenCalledWith({
      statusCode: 402,
      paymentRequired: {
        price: '0.001',
        currency: 'USDC',
        network: 'base',
        description: 'Premium weather data',
        bnplAccepted: true,
      },
    })
    expect(next).not.toHaveBeenCalled()
  })

  it('passes through for non-configured routes', () => {
    const req = createMockReq('GET', '/api/free-endpoint')
    const res = createMockRes()
    const next = vi.fn()

    middleware(req, res, next)

    expect(next).toHaveBeenCalled()
    expect(res._status).not.toHaveBeenCalled()
  })

  it('passes through when valid x-payment header is present', () => {
    const req = createMockReq('GET', '/api/weather', {
      'x-payment': JSON.stringify({ transactionId: 'tx-123', approved: true }),
    })
    const res = createMockRes()
    const next = vi.fn()

    middleware(req, res, next)

    expect(next).toHaveBeenCalled()
    expect(res._status).not.toHaveBeenCalled()
  })

  it('returns 402 when x-payment header is invalid JSON', () => {
    const req = createMockReq('GET', '/api/weather', { 'x-payment': 'not-json' })
    const res = createMockRes()
    const next = vi.fn()

    middleware(req, res, next)

    expect(res._status).toHaveBeenCalledWith(402)
    expect(res._json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Invalid payment proof format',
      })
    )
    expect(next).not.toHaveBeenCalled()
  })

  it('returns 402 when x-payment header is missing transactionId', () => {
    const req = createMockReq('GET', '/api/weather', {
      'x-payment': JSON.stringify({ approved: true }),
    })
    const res = createMockRes()
    const next = vi.fn()

    middleware(req, res, next)

    expect(res._status).toHaveBeenCalledWith(402)
    expect(res._json).toHaveBeenCalledWith(
      expect.objectContaining({
        error: 'Invalid payment proof: missing transactionId',
      })
    )
    expect(next).not.toHaveBeenCalled()
  })

  it('defaults bnplAccepted to true when not specified', () => {
    const req = createMockReq('POST', '/api/analyze')
    const res = createMockRes()
    const next = vi.fn()

    middleware(req, res, next)

    expect(res._status).toHaveBeenCalledWith(402)
    expect(res._json).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentRequired: expect.objectContaining({
          bnplAccepted: true,
        }),
      })
    )
  })

  it('does not match when method differs', () => {
    const req = createMockReq('POST', '/api/weather')
    const res = createMockRes()
    const next = vi.fn()

    middleware(req, res, next)

    expect(next).toHaveBeenCalled()
    expect(res._status).not.toHaveBeenCalled()
  })
})
