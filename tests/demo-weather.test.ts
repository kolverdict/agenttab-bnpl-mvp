import { describe, it, expect } from 'vitest'
import { GET } from '@/app/api/demo/premium-weather/route'
import { NextRequest } from 'next/server'

describe('Premium Weather API (demo)', () => {
  it('returns 402 with proper body when no x-payment header', async () => {
    const req = new NextRequest('http://localhost:3000/api/demo/premium-weather')
    const res = await GET(req)

    expect(res.status).toBe(402)

    const body = await res.json()
    expect(body.price).toBe('0.05')
    expect(body.currency).toBe('USDC')
    expect(body.network).toBe('base')
    expect(body.receiver).toBeDefined()
    expect(body.description).toBeDefined()
    expect(body.bnplAccepted).toBe(true)
  })

  it('returns X-Payment-Required header in the 402 response', async () => {
    const req = new NextRequest('http://localhost:3000/api/demo/premium-weather')
    const res = await GET(req)

    expect(res.status).toBe(402)

    const header = res.headers.get('X-Payment-Required')
    expect(header).not.toBeNull()

    const parsed = JSON.parse(header!)
    expect(parsed.price).toBe('0.05')
    expect(parsed.currency).toBe('USDC')
    expect(parsed.network).toBe('base')
    expect(parsed.receiver).toBeDefined()
    expect(parsed.description).toBeDefined()
    expect(parsed.bnplAccepted).toBe(true)
  })

  it('returns 200 with weather data when x-payment header is present', async () => {
    const req = new NextRequest('http://localhost:3000/api/demo/premium-weather', {
      headers: {
        'x-payment': JSON.stringify({ transactionId: 'tx-123', approved: true }),
      },
    })
    const res = await GET(req)

    expect(res.status).toBe(200)

    const body = await res.json()
    expect(body.location).toBe('San Francisco, CA')
    expect(body.temperature).toBe(68)
    expect(body.conditions).toBe('Partly Cloudy')
    expect(body.humidity).toBe(55)
    expect(body.wind).toBe('12 mph NW')
    expect(body.forecast).toHaveLength(3)
  })

  it('returns 402 when x-payment header is invalid JSON', async () => {
    const req = new NextRequest('http://localhost:3000/api/demo/premium-weather', {
      headers: {
        'x-payment': 'not-json',
      },
    })
    const res = await GET(req)

    expect(res.status).toBe(402)
    const body = await res.json()
    expect(body.error).toBe('Invalid payment proof format')
  })

  it('returns 402 when x-payment header is missing transactionId', async () => {
    const req = new NextRequest('http://localhost:3000/api/demo/premium-weather', {
      headers: {
        'x-payment': JSON.stringify({ approved: true }),
      },
    })
    const res = await GET(req)

    expect(res.status).toBe(402)
    const body = await res.json()
    expect(body.error).toBe('Invalid payment proof: missing transactionId')
  })
})
