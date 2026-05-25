import { describe, it, expect, vi } from 'vitest'
import { signPayload, dispatchWebhook } from '@/lib/webhook-dispatcher'
import { createHmac } from 'crypto'

describe('signPayload', () => {
  it('produces a valid HMAC-SHA256 signature', () => {
    const payload = '{"event":"payment.received","timestamp":"2024-01-01T00:00:00.000Z","data":{}}'
    const secret = 'test-secret-key'
    const result = signPayload(payload, secret)

    const expected = createHmac('sha256', secret).update(payload).digest('hex')
    expect(result).toBe(expected)
  })

  it('produces different signatures for different secrets', () => {
    const payload = '{"event":"payment.received"}'
    const sig1 = signPayload(payload, 'secret-1')
    const sig2 = signPayload(payload, 'secret-2')
    expect(sig1).not.toBe(sig2)
  })

  it('produces different signatures for different payloads', () => {
    const secret = 'test-secret'
    const sig1 = signPayload('payload-1', secret)
    const sig2 = signPayload('payload-2', secret)
    expect(sig1).not.toBe(sig2)
  })
})

describe('dispatchWebhook', () => {
  it('returns true on successful dispatch', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', mockFetch)

    const result = await dispatchWebhook(
      'https://example.com/webhook',
      'test-secret',
      'payment.received',
      { transactionId: 'tx-123' }
    )

    expect(result).toBe(true)
    expect(mockFetch).toHaveBeenCalledTimes(1)

    const [url, options] = mockFetch.mock.calls[0]
    expect(url).toBe('https://example.com/webhook')
    expect(options.method).toBe('POST')
    expect(options.headers['Content-Type']).toBe('application/json')
    expect(options.headers['X-Webhook-Signature']).toBeDefined()

    vi.unstubAllGlobals()
  })

  it('returns false on network error', async () => {
    const mockFetch = vi.fn().mockRejectedValue(new Error('Network error'))
    vi.stubGlobal('fetch', mockFetch)

    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const result = await dispatchWebhook(
      'https://example.com/webhook',
      'test-secret',
      'payment.failed',
      { error: 'insufficient_funds' }
    )

    expect(result).toBe(false)
    consoleSpy.mockRestore()
    vi.unstubAllGlobals()
  })

  it('includes valid signature in headers', async () => {
    const mockFetch = vi.fn().mockResolvedValue({ ok: true })
    vi.stubGlobal('fetch', mockFetch)

    await dispatchWebhook(
      'https://example.com/webhook',
      'my-secret',
      'refund.created',
      { amount: '10.00' }
    )

    const [, options] = mockFetch.mock.calls[0]
    const body = options.body
    const expectedSig = signPayload(body, 'my-secret')
    expect(options.headers['X-Webhook-Signature']).toBe(expectedSig)

    vi.unstubAllGlobals()
  })
})
